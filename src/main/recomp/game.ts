import { Context, Layer } from 'effect';

import type { NeededItem } from '../../shared/tracker-state';
import type { Game, GameCheck } from '../game';
import { itemNameOf } from './item-names';
import { findChecksNeeds } from './logic/check-needs';
import { findLocationsInLogic, type LogicSeed } from './logic/engine';
import { locations as apLocations } from './logic/generated/locations';
import type { LogicSettings } from './logic/settings';
import { placeInZone } from './zones';

/** What the recomp game needs from a seed, whichever source read it. */
export type RecompSeed = {
  readonly locations: ReadonlyArray<{
    /** Archipelago's ID for the location, which checked locations use. */
    readonly id: number;
    readonly name: string;
    /** The item placed here, by its name in the apworld. */
    readonly item: string;
  }>;
  /** The starting items, by their names in the apworld. */
  readonly startingItems: ReadonlyArray<string>;
  readonly settings: LogicSettings;
};

const locationsByName = new Map<string, (typeof apLocations)[number]>(
  apLocations.map((location) => [location.name, location])
);

/** What's worked out once per seed: its checks, and what logic needs from it. */
type Prepared = { readonly checks: ReadonlyArray<GameCheck>; readonly logic: LogicSeed };

const prepared = new WeakMap<RecompSeed, Prepared>();

/**
 * Works out a seed's checks and logic once, since the tracker asks on every change.
 *
 * @param seed - The seed.
 * @returns Its checks, in the seed's order, and what logic needs from it.
 */
const prepare = (seed: RecompSeed) => {
  const known = prepared.get(seed);
  if (known) return known;

  const checks = seed.locations.map(({ name, item }) => {
    const location = locationsByName.get(name);
    return {
      name,
      // A location from a newer apworld than the logic was converted from shows in Other.
      zone: location ? placeInZone(location) : 'other',
      countedElsewhere: false,
      item: { key: itemNameOf(item), name: item }
    } satisfies GameCheck;
  });
  const logic = {
    settings: seed.settings,
    locations: new Set(seed.locations.map(({ name }) => name))
  };

  const result = { checks, logic };
  prepared.set(seed, result);
  return result;
};

/**
 * Lists every item found: the starting items and the items at checked locations. The mod never
 * removes items, so that's everything the player has.
 *
 * @param seed - The seed.
 * @param checked - The checked locations' IDs.
 * @returns The items, by their names in the apworld.
 */
const findFound = (seed: RecompSeed, checked: ReadonlySet<number>) => [
  ...seed.startingItems,
  ...seed.locations.flatMap(({ id, item }) => (checked.has(id) ? [item] : []))
];

/** Recomp's game: the converted apworld logic, and its seeds' locations sorted into zones. */
export class RecompGame extends Context.Service<RecompGame, Game<RecompSeed>>()(
  'mm3d-randomizer-tracker/main/recomp/RecompGame'
) {
  /** Recomp game live layer. */
  static readonly layer = Layer.succeed(
    RecompGame,
    RecompGame.of({
      checks: (seed) => prepare(seed).checks,

      startingItems: (seed) =>
        seed.startingItems.flatMap((item) => {
          const name = itemNameOf(item);
          return name ? [name] : [];
        }),

      // A new file starts on one heart, and `Link's Inventory (Heart Item #...)` gives the rest.
      baseHearts: 1,

      collected: (seed, checked) => seed.locations.map(({ id }) => checked.has(id)),

      inLogic: (seed, checked) => {
        const inLogic = findLocationsInLogic(prepare(seed).logic, findFound(seed, checked));
        return seed.locations.map(({ name }) => inLogic.has(name));
      },

      findNeeds: (seed, checked, ids) => {
        // Items still out there are the ones at unchecked locations. That holds for solo, which
        // knows the whole seed; multiworld will count them another way (see the build plan).
        const missing = new Map<string, number>();
        for (const { id, item } of seed.locations) {
          if (!checked.has(id)) missing.set(item, (missing.get(item) ?? 0) + 1);
        }

        const queries = ids.flatMap((id) => {
          const location = seed.locations[id];
          return location && !checked.has(location.id) ? [{ id, location: location.name }] : [];
        });

        const toNeededItem = ({ name, count }: { name: string; count: number }): NeededItem => ({
          key: itemNameOf(name),
          name,
          count
        });

        const needs = findChecksNeeds(
          prepare(seed).logic,
          findFound(seed, checked),
          missing,
          queries
        );
        return new Map(
          [...needs].map(([id, each]) => [
            id,
            each.kind === 'unreachable'
              ? each
              : { kind: each.kind, items: each.items.map(toNeededItem) }
          ])
        );
      }
    })
  );
}
