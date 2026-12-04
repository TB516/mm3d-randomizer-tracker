import * as NodeFileSystem from '@effect/platform-node/NodeFileSystem';
import * as NodePath from '@effect/platform-node/NodePath';
import { Context, Effect, FileSystem, Layer, Path, Schema } from 'effect';
import { app } from 'electron';

import type { SessionChoice } from '../shared/tracker-state';

const settingsFileName = 'settings.json';

/** A session to open again, as the settings file stores it. */
const RememberedSession = Schema.Struct({
  kind: Schema.Literal('mm3d'),
  path: Schema.String
}) satisfies Schema.Codec<SessionChoice>;

/** The settings file's contents. */
const SettingsFile = Schema.fromJsonString(
  Schema.Struct({ session: Schema.optional(RememberedSession) }),
  { space: 2 }
);

/** What the app remembers between launches. */
export class Settings extends Context.Service<
  Settings,
  {
    /** The last session, from an earlier launch, if there is one. */
    readonly session: Effect.Effect<SessionChoice | undefined>;

    /**
     * Remembers a session to open again on the next launch.
     *
     * @param session - The session.
     */
    readonly rememberSession: (session: SessionChoice) => Effect.Effect<void>;
  }
>()('mm3d-randomizer-tracker/main/Settings') {
  /** Settings live layer, stored in Electron's per-user app folder. */
  static readonly layer = Layer.effect(
    Settings,
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;

      // `~/.config/mm3d-randomizer-tracker` on Linux, or under `$XDG_CONFIG_HOME` when that's set.
      const directory = app.getPath('userData');
      const file = path.join(directory, settingsFileName);

      const session = fs.readFileString(file).pipe(
        Effect.flatMap(Schema.decodeEffect(SettingsFile)),
        Effect.map((settings) => settings.session),
        // No file yet is the normal first launch, and an unreadable one counts as no settings.
        Effect.orElseSucceed(() => undefined)
      );

      const rememberSession = Effect.fn('Settings.rememberSession')(
        function* (session: SessionChoice) {
          const contents = yield* Schema.encodeEffect(SettingsFile)({ session });

          yield* fs.makeDirectory(directory, { recursive: true });
          yield* fs.writeFileString(file, contents);
        },
        // Not being able to save only costs choosing the session again next launch.
        Effect.catch((error) => Effect.logError('Could not save settings', error))
      );

      return Settings.of({ session, rememberSession });
    })
  ).pipe(Layer.provide(Layer.mergeAll(NodeFileSystem.layer, NodePath.layer)));
}
