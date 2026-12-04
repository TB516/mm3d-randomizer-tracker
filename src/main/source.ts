import type { Effect, Stream } from 'effect';

import type { Inventory } from '../shared/inventory';
import type { SourceStatus } from '../shared/tracker-state';

/** What one read of the player's progress found. */
export type Progress = {
  /** The IDs of the seed's checked locations, as the seed's own format numbers them. */
  readonly checked: ReadonlySet<number>;
  /** What the save holds now, from a source that can read it live, or null from one that can't. */
  readonly held: Inventory | null;
};

/** What a source has read so far. */
export type SourceState<Seed> = {
  readonly status: SourceStatus;
  /** The seed, once it's loaded. */
  readonly seed: Seed | null;
  /** The latest read of the player's progress, only while tracking. */
  readonly progress: Progress | null;
};

/**
 * Where a session's seed and progress come from. It reports what it read and nothing worked out
 * from it, which is the game's job. Each implementation is its own service, with its seed's type.
 */
export type Source<Seed> = {
  /** The current state, then each change to it. */
  readonly changes: Stream.Stream<SourceState<Seed>>;

  /** Drops what the source is reading from and starts reaching it again from scratch. */
  readonly restart: Effect.Effect<void>;
};
