import { Effect, Option, Stream } from 'effect';
import { describe, expect, it } from 'vitest';

import type { Source, SourceState } from '../source';
import { makeTracker, type Tracker } from '../tracker';
import { RecompGame, type RecompSeed } from './game';

const seed: RecompSeed = {
  locations: [
    { id: 101, name: "Link's Inventory (Kokiri Sword)", item: 'Progressive Sword' },
    { id: 102, name: "Link's Inventory (Heart Item #1)", item: 'Heart Container' },
    { id: 103, name: "Link's Inventory (Heart Item #2)", item: 'Heart Container' },
    { id: 104, name: 'North Clock Town Tree HP', item: 'Hookshot' },
    { id: 105, name: 'Keaton Quiz', item: 'Blue Rupee' },
    { id: 106, name: 'Clock Town Postbox', item: 'Keaton Mask' }
  ],
  startingItems: ['Song of Healing'],
  settings: {
    moonRemainsRequired: 4,
    majoraRemainsRequired: 4,
    requiredSkullTokens: 30,
    requiredStrayFairies: 15,
    remainsAllowBossWarps: false,
    shopPrices: [],
    skullsanity: 1
  }
};

/**
 * Builds a tracker over a source that reports one state, and runs a query against it.
 *
 * @param checked - The checked locations' IDs.
 * @param query - What to ask the tracker.
 * @returns The query's answer.
 */
const withTracker = <A>(
  checked: ReadonlyArray<number>,
  query: (tracker: Tracker['Service']) => Effect.Effect<A>
) => {
  const state: SourceState<RecompSeed> = {
    status: { status: 'tracking' },
    seed,
    progress: { checked: new Set(checked), held: null }
  };
  const source: Source<RecompSeed> = { changes: Stream.make(state), restart: Effect.void };

  return Effect.gen(function* () {
    const tracker = yield* makeTracker(
      { kind: 'recomp-solo', path: 'seed.zip' },
      source,
      yield* RecompGame
    );
    return yield* query(tracker);
  }).pipe(Effect.provide(RecompGame.layer), Effect.scoped, Effect.runPromise);
};

const firstState = (tracker: Tracker['Service']) =>
  Stream.runHead(tracker.changes).pipe(Effect.map(Option.getOrNull));

describe('recomp game', () => {
  it('builds the inventory from found items, starting from one heart', async () => {
    const state = await withTracker([101, 102, 103], firstState);

    expect(state?.inventory).toMatchObject({
      sword: 'KokiriSword',
      maxHearts: 3,
      songs: ['SongOfHealing']
    });
    expect(state?.inventory?.items).not.toContain('Hookshot');
  });

  it('sorts checks into zones and only shows the items at checked ones', async () => {
    const checks = (await withTracker([101], firstState))?.checks ?? [];

    expect(checks.map(({ zone }) => zone)).toEqual([
      'southClockTown',
      'southClockTown',
      'southClockTown',
      'northClockTown',
      'northClockTown',
      'southClockTown'
    ]);
    expect(checks[0]?.item).toEqual({ key: 'ITEM_PROGRESSIVE_SWORD', name: 'Progressive Sword' });
    expect(checks[3]).toMatchObject({ collected: false, inLogic: true, item: null });
  });

  it("names a check's needs with the game's item names", async () => {
    const needs = await withTracker([], (tracker) => tracker.findNeeds([4]));

    expect(needs[4]).toEqual({
      kind: 'anyOf',
      items: [{ key: 'ITEM_MASK_KEATON', name: 'Keaton Mask', count: 1 }]
    });
  });
});
