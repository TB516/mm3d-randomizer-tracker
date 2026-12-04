<script lang="ts">
  import type { TrackerState } from '../../../shared/tracker-state';
  import { sessionKindLabels, sessionLabel } from '../lib/sessions';

  let {
    state,
    onswitch
  }: {
    state: TrackerState | null | undefined;
    /** Opens the landing screen to switch sessions. */
    onswitch: () => void;
  } = $props();

  // A short name tells seeds apart. The full path shows on hover.
  const session = $derived(state?.session ?? null);
</script>

<header>
  <h1>MM3D Randomizer Tracker</h1>

  <button
    class="seed"
    title={session ? `${session.path}\nClick to switch sessions` : 'Choose a seed'}
    onclick={onswitch}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2h8.4A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"
      />
    </svg>
    {#if session}<span class="kind">{sessionKindLabels[session.kind]}</span>{/if}
    <span class="name">{session ? sessionLabel(session) : 'Choose a seed'}</span>
  </button>
</header>

<style>
  header {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 0 16px;
  }

  h1 {
    flex: none;
    white-space: nowrap;
    font-size: 16px;
    letter-spacing: 0.01em;
  }

  /* The current seed, shown as a file: clicking it opens the picker. */
  .seed {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    padding: 5px 11px 5px 9px;
    border: 0;
    border-radius: 8px;
    background: var(--surface);
    color: var(--ink);
    font-size: 13px;
  }

  .seed:hover {
    background: var(--surface-raised);
  }

  .kind {
    flex: none;
    padding: 1px 6px;
    border-radius: 5px;
    background: var(--well);
    color: var(--dim);
    font-size: 11px;
    font-weight: 600;
  }

  .name {
    max-width: 320px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .seed svg {
    flex: none;
    width: 16px;
    height: 16px;
    fill: var(--moon);
  }
</style>
