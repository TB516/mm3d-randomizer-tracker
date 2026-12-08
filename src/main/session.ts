import { Context, Effect, Exit, Layer, Scope, Semaphore, Stream, SubscriptionRef } from 'effect';

import type { ChecksNeeds, SessionChoice, TrackerState } from '../shared/tracker-state';
import { mm3dSession } from './mm3d/session';
import { MultiworldPasswords } from './recomp/multiworld/passwords';
import { recompMultiworldSession } from './recomp/multiworld/session';
import { recompSoloSession } from './recomp/solo/session';
import { Settings } from './settings';
import { Tracker } from './tracker';

/** The open session: its tracker, and the scope everything it started runs in. */
type OpenSession = { readonly scope: Scope.Closeable; readonly tracker: Tracker['Service'] };

/**
 * Picks a session's layer: its source and game, defined once per kind.
 *
 * @param choice - The session to open.
 * @param password - Saved room password for multiworld sessions, if any.
 * @returns The layer that builds its tracker.
 */
const sessionLayer = (choice: SessionChoice, password = '') => {
  switch (choice.kind) {
    case 'mm3d':
      return mm3dSession(choice);
    case 'recomp-solo':
      return recompSoloSession(choice);
    case 'recomp-multiworld':
      return recompMultiworldSession(choice, password);
  }
};

/** The session the tracker follows. Only one is open at a time. */
export class Session extends Context.Service<
  Session,
  {
    /** The open session's state, then each change to it. Null while none is open. */
    readonly changes: Stream.Stream<TrackerState | null>;

    /**
     * Closes the open session, opens another, and remembers it for the next launch once its seed
     * loads. A seed that doesn't load is reported through `changes`, not as a failure.
     *
     * @param choice - The session to open.
     * @param passwordOverride - Optional password entered in the connect form (saved only after
     *   connecting succeeds, leaving any existing saved password intact when omitted).
     */
    readonly open: (choice: SessionChoice, passwordOverride?: string) => Effect.Effect<void>;

    /** Starts the open session's source again, after tracking stopped on an unexpected error. */
    readonly restart: Effect.Effect<void>;

    /**
     * Works out what checks out of logic need, in the open session.
     *
     * @param ids - The checks' `id`s from the state.
     * @returns The checks out of logic and not collected, by ID.
     */
    readonly findNeeds: (ids: ReadonlyArray<number>) => Effect.Effect<ChecksNeeds>;
  }
>()('mm3d-randomizer-tracker/main/Session') {
  /**
   * Session live layer. Opens the last session from an earlier launch, if there is one. Takes the
   * settings from the app's layer, which the page's commands share.
   */
  static readonly layer = Layer.effect(
    Session,
    Effect.gen(function* () {
      const settings = yield* Settings;
      const passwords = yield* MultiworldPasswords;
      const current = yield* SubscriptionRef.make<OpenSession | null>(null);
      // Opening one session at a time keeps two from both reaching the same emulator.
      const opening = yield* Semaphore.make(1);

      const closeCurrent = Effect.gen(function* () {
        const previous = yield* SubscriptionRef.get(current);
        if (previous) yield* Scope.close(previous.scope, Exit.void);
      });

      /**
       * Remembers a session once its seed loads, since only one that loaded is worth coming back
       * to. For multiworld sessions with a freshly entered password, persists the password only
       * after connecting succeeds.
       *
       * @param choice - The session.
       * @param tracker - Its tracker.
       * @param passwordOverride - Newly entered multiworld password to save on success.
       */
      const rememberOnceLoaded = (
        choice: SessionChoice,
        tracker: Tracker['Service'],
        passwordOverride?: string
      ) =>
        tracker.changes.pipe(
          Stream.filter(
            ({ status }) =>
              status.status !== 'loading' &&
              status.status !== 'connecting' &&
              status.status !== 'error'
          ),
          Stream.take(1),
          Stream.runForEach(() =>
            Effect.gen(function* () {
              if (choice.kind === 'recomp-multiworld' && passwordOverride) {
                yield* passwords.set(choice.address, choice.slot, passwordOverride);
              }
              yield* settings.rememberSession(choice);
            })
          )
        );

      const open = Effect.fn('Session.open')(
        function* (choice: SessionChoice, passwordOverride?: string) {
          // The page keeps the closed session's last state until the new one replaces it, so it
          // never flashes the no-session screen in between.
          yield* closeCurrent;

          const password =
            choice.kind === 'recomp-multiworld'
              ? passwordOverride || (yield* passwords.get(choice.address, choice.slot)) || ''
              : '';

          const scope = yield* Scope.make();
          yield* Effect.gen(function* () {
            const context = yield* Layer.buildWithScope(sessionLayer(choice, password), scope);
            const tracker = Context.get(context, Tracker);
            yield* Effect.forkIn(rememberOnceLoaded(choice, tracker, passwordOverride), scope);

            yield* SubscriptionRef.set(current, { scope, tracker });
          }).pipe(
            Effect.onExit((exit) =>
              Exit.isSuccess(exit)
                ? Effect.void
                : Scope.close(scope, exit).pipe(Effect.andThen(SubscriptionRef.set(current, null)))
            )
          );
        },
        (effect) => opening.withPermit(effect)
      );

      yield* Effect.addFinalizer(() => opening.withPermit(closeCurrent));

      const remembered = yield* settings.session;
      if (remembered) yield* open(remembered);

      const restart = Effect.gen(function* () {
        const session = yield* SubscriptionRef.get(current);
        if (session) yield* session.tracker.restart;
      });

      const findNeeds = Effect.fn('Session.findNeeds')(function* (ids: ReadonlyArray<number>) {
        const session = yield* SubscriptionRef.get(current);
        if (!session) return {};

        return yield* session.tracker.findNeeds(ids);
      });

      return Session.of({
        changes: SubscriptionRef.changes(current).pipe(
          Stream.switchMap((session) => (session ? session.tracker.changes : Stream.make(null)))
        ),
        open,
        restart,
        findNeeds
      });
    })
  );
}
