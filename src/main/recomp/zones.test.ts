import { describe, expect, it } from 'vitest';

import type { ZoneId } from '../../shared/zones';
import { evaluateLogic } from './logic/engine';
import type { LocationName } from './logic/generated/locations';
import { locations } from './logic/generated/locations';
import type { LogicSettings } from './logic/settings';
import { displayNameOf, placeInZones } from './zones';

const placementsOf = (name: LocationName) => {
  const location = locations.find((location) => location.name === name);
  if (!location) throw new Error(`No location ${name}`);

  return placeInZones(location);
};

describe('placeInZones', () => {
  it('sorts every apworld location into a zone', () => {
    const unsorted = locations.filter((location) =>
      placeInZones(location).some(({ zone }) => zone === 'other')
    );
    expect(unsorted.map((location) => location.name)).toEqual([]);
  });

  it.each<[LocationName, ZoneId]>([
    ["Link's Inventory (Kokiri Sword)", 'southClockTown'],
    ['Top of Clock Tower (Song of Time)', 'southClockTown'],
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
    expect(placementsOf(name)).toEqual([{ zone, countedElsewhere: false }]);
  });

  it.each<[LocationName, readonly [ZoneId, ZoneId]]>([
    ['Tingle Clock Town Map Purchase', ['northClockTown', 'ikanaCanyon']],
    ['Tingle Woodfall Map Purchase', ['northClockTown', 'roadToSouthernSwamp']],
    ['Tingle Snowhead Map Purchase', ['roadToSouthernSwamp', 'twinIslands']],
    ['Tingle Romani Ranch Map Purchase', ['twinIslands', 'milkRoad']],
    ['Tingle Great Bay Map Purchase', ['milkRoad', 'greatBayCoast']],
    ['Tingle Stone Tower Map Purchase', ['greatBayCoast', 'ikanaCanyon']]
  ])('places %s in both %s with the second copy countedElsewhere', (name, [primary, secondary]) => {
    const placements = placementsOf(name);
    expect(placements.map(({ zone, countedElsewhere }) => ({ zone, countedElsewhere }))).toEqual([
      { zone: primary, countedElsewhere: false },
      { zone: secondary, countedElsewhere: true }
    ]);
    expect(placements[0].rule).toBeTypeOf('function');
    expect(placements[1]?.rule).toBeTypeOf('function');
  });

  it('places only Clock Town and Woodfall Tingle maps in North Clock Town', () => {
    const northClockTownTingle = locations
      .filter(
        (location) =>
          location.name.startsWith('Tingle ') &&
          placeInZones(location).some(({ zone }) => zone === 'northClockTown')
      )
      .map((location) => location.name);

    expect(northClockTownTingle).toEqual([
      'Tingle Clock Town Map Purchase',
      'Tingle Woodfall Map Purchase'
    ]);
  });

  it('matches each Tingle map apworld rule as the union of its two per-spot rules', () => {
    const tingleLocations = locations.filter((location) => location.name.startsWith('Tingle '));
    const settings: LogicSettings = {
      moonRemainsRequired: 4,
      majoraRemainsRequired: 4,
      requiredSkullTokens: 30,
      requiredStrayFairies: 15,
      remainsAllowBossWarps: false,
      shopPrices: [],
      skullsanity: 1
    };
    const seed = { settings, locations: new Set(tingleLocations.map(({ name }) => name)) };
    const itemSets: ReadonlyArray<ReadonlyArray<string>> = [
      [],
      ['Deku Mask', 'Progressive Magic'],
      ['Progressive Bow'],
      ['Progressive Bow', 'Ocarina of Time', "Epona's Song"],
      ['Progressive Bow', 'Ocarina of Time', "Epona's Song", 'Garo Mask', 'Hookshot'],
      [
        'Progressive Bow',
        'Progressive Magic',
        'Ice Arrow',
        'Ocarina of Time',
        "Epona's Song",
        'Garo Mask',
        'Hookshot'
      ],
      ['Progressive Bow', 'Ocarina of Time', 'Sonata of Awakening', 'Deku Mask']
    ];

    for (const items of itemSets) {
      const { inLogic, state } = evaluateLogic(seed, items);
      for (const location of tingleLocations) {
        const anySpotPasses = placeInZones(location).some(({ rule }) => Boolean(rule?.(state)));
        expect(anySpotPasses, `${location.name} with [${items.join(', ')}]`).toBe(
          inLogic.has(location.name)
        );
      }
    }
  });

  it('folds the inverted temple into Stone Tower Temple', () => {
    const inverted = locations.filter(
      (location) => location.region === 'Stone Tower Temple (Inverted)'
    );
    expect(inverted.length).toBeGreaterThan(0);
    expect(new Set(inverted.flatMap(placeInZones).map(({ zone }) => zone))).toEqual(
      new Set(['stoneTowerTemple'])
    );
  });
});

describe('displayNameOf', () => {
  it('gives every apworld location a non-empty, unique display name within its zone', () => {
    expect(locations).toHaveLength(420);

    const seenByZone = new Map<ZoneId, Set<string>>();
    for (const location of locations) {
      for (const { zone } of placeInZones(location)) {
        const display = displayNameOf(location.name, zone);
        expect(display.trim(), `${location.name} in ${zone}`).toBe(display);
        expect(display.length, `${location.name} in ${zone}`).toBeGreaterThan(0);

        const seen = seenByZone.get(zone) ?? new Set<string>();
        expect(seen.has(display), `duplicate "${display}" in ${zone}`).toBe(false);
        seen.add(display);
        seenByZone.set(zone, seen);
      }
    }
  });

  it.each<[LocationName, string]>([
    ['Great Bay Healing Zora', 'Healing Zora (Mikau)'],
    ['Laundry Pool Musician', 'Musician (Guru-Guru)'],
    ['Road to Ikana Invisible Soldier', 'Invisible Soldier (Shiro)'],
    ['East Clock Town Mayors Wife', "Mayor's Office Madame Aroma"],
    ["Bomber's Hideout Astral Observatory", "Astral Observatory (Moon's Tear)"],
    ['Woodfall Temple Entrance Chest SF', 'Entrance Chest SF'],
    [
      'Stone Tower Temple Inverted Entrance Room Sun Face Chest',
      'Inverted Entrance Room Sun Face Chest'
    ],
    ['North Clock Town Tree HP', 'Tree HP'],
    ['South Clock Town Corner Chest', 'Corner Chest'],
    ['East Clock Town Archery Roof Chest', 'Archery Roof Chest'],
    ['West Clock Town Bank 200 Rupees', 'Bank 200 Rupees'],
    ['Clock Town Trading Post Shop Item 1', 'Trading Post Shop Item 1'],
    ['Clock Town Bomb Shop Item 1', 'Bomb Shop Item 1'],
    ['Swamp Spider House Reward', 'Reward'],
    ['Ocean Spider House Ramp Upper Token', 'Ramp Upper Token'],
    ['Termina Stump Chest', 'Stump Chest'],
    ['Graveyard Day 1 Bats Chest', 'Day 1 Bats Chest'],
    ['Ikana Well Cow', 'Cow'],
    ['Stone Tower Inverted Left Chest', 'Inverted Left Chest'],
    ['Moon Deku Trial HP', 'Deku Trial HP'],
    ['Stone Tower Great Fairy Reward', 'Stone Tower Great Fairy Reward'],
    ['Great Bay Great Fairy Reward', 'Great Bay Great Fairy Reward']
  ])('formats %s as %s', (rawName, expected) => {
    const [{ zone }] = placementsOf(rawName);
    expect(displayNameOf(rawName, zone)).toBe(expected);
  });

  it('preserves Inverted on every inverted Stone Tower Temple check', () => {
    const inverted = locations.filter(
      (location) => location.region === 'Stone Tower Temple (Inverted)'
    );
    expect(inverted.length).toBeGreaterThan(0);

    for (const location of inverted) {
      expect(displayNameOf(location.name, 'stoneTowerTemple')).toMatch(/^Inverted /);
    }
  });
});
