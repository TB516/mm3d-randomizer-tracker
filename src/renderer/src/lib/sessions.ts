import type { SessionChoice, SessionKind } from '../../../shared/tracker-state';

/** Each kind of session's short name, for the top bar. */
export const sessionKindLabels: Record<SessionKind, string> = {
  mm3d: 'MM3D',
  'recomp-solo': 'Recomp solo'
};

/**
 * Names a session's seed file briefly. MM3D seeds are all `code.ips`, so their folder tells them
 * apart; recomp solo seeds carry the seed's number in the file name.
 *
 * @param session - The session.
 * @returns The folder and file name for MM3D, or the file name for recomp solo.
 */
export const sessionLabel = (session: SessionChoice) => {
  const parts = session.path.split(/[\\/]/);
  return parts.slice(session.kind === 'mm3d' ? -2 : -1).join('/');
};

/**
 * Whether two sessions are the same seed file.
 *
 * @param a - One session.
 * @param b - The other, or none.
 * @returns Whether they match.
 */
export const sameSession = (a: SessionChoice, b: SessionChoice | null | undefined) =>
  a.kind === b?.kind && a.path === b.path;
