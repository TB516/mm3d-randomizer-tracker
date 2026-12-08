import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Effect, Option, Stream } from 'effect';
import { afterEach, describe, expect, it } from 'vitest';

import type { SessionChoice } from '../shared/tracker-state';
import { Settings } from './settings';

let folder: string | undefined;
afterEach(() => {
  if (folder) rmSync(folder, { recursive: true, force: true });
});

const solo = (seed: string): SessionChoice => ({
  kind: 'recomp-solo',
  path: `/saves/AP_${seed}_solo.zip`
});
const mm3d: SessionChoice = { kind: 'mm3d', path: '/seeds/a/code.ips' };

/**
 * Runs something against settings stored in a folder.
 *
 * @param directory - The folder.
 * @param use - What to do with the settings.
 * @returns Its result.
 */
const withSettings = <A>(
  directory: string,
  use: (settings: Settings['Service']) => Effect.Effect<A>
) => Settings.use(use).pipe(Effect.provide(Settings.layerAt(directory)), Effect.runPromise);

describe('settings', () => {
  it('keeps up to eight recent sessions of each kind, newest first, and the last one', async () => {
    folder = mkdtempSync(join(tmpdir(), 'settings-'));

    await withSettings(folder, (settings) =>
      Effect.forEach(
        [
          solo('1'),
          mm3d,
          solo('2'),
          solo('3'),
          solo('4'),
          solo('5'),
          solo('6'),
          solo('7'),
          solo('8'),
          solo('1'),
          solo('9')
        ],
        (session) => settings.rememberSession(session)
      )
    );

    // A new launch reads them back from the file.
    const [recent, last] = await withSettings(folder, (settings) =>
      Effect.all([
        Stream.runHead(settings.recent).pipe(Effect.map(Option.getOrNull)),
        settings.session
      ])
    );
    expect(recent).toEqual({
      mm3d: [mm3d],
      'recomp-solo': [
        solo('9'),
        solo('1'),
        solo('8'),
        solo('7'),
        solo('6'),
        solo('5'),
        solo('4'),
        solo('3')
      ]
    });
    expect(last).toEqual(solo('9'));
  });

  it('remembers the folder each kind of picker chose from', async () => {
    folder = mkdtempSync(join(tmpdir(), 'settings-'));

    await withSettings(folder, (settings) => settings.rememberFolder('recomp-solo', '/saves'));

    const folders = await withSettings(folder, (settings) =>
      Effect.all([settings.folder('recomp-solo'), settings.folder('mm3d')])
    );
    expect(folders).toEqual(['/saves', undefined]);
    expect(JSON.parse(readFileSync(join(folder, 'settings.json'), 'utf8'))).toEqual({
      folders: { 'recomp-solo': '/saves' }
    });
  });
});
