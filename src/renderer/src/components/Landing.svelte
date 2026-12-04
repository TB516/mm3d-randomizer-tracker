<script lang="ts">
  import type { RecentSessions, SessionChoice, SessionKind } from '../../../shared/tracker-state';
  import termina from '../assets/termina.png';
  import { icons } from '../lib/inventory-tiles';
  import { sameSession, sessionLabel } from '../lib/sessions';

  let {
    active,
    activeErrored = false,
    onback,
    onopened
  }: {
    /** The open session, which keeps running until another is chosen. Null with none open. */
    active: SessionChoice | null;
    /** Whether the open session is stuck in an error state, so clicking its recent entry retries it. */
    activeErrored?: boolean;
    /** Goes back to the open session's tracker. Null with none open. */
    onback: (() => void) | null;
    /** Called once a session is opened from here. */
    onopened: () => void;
  } = $props();

  let recent = $state<RecentSessions>({ mm3d: [], 'recomp-solo': [] });
  $effect(() =>
    window.api.watchRecentSessions((next) => {
      recent = next;
    })
  );

  /** One banner per way to track a game. */
  type Banner = {
    readonly id: string;
    /** The session kind its picker opens, or null for one that isn't available yet. */
    readonly kind: SessionKind | null;
    readonly title: string;
    readonly badge: string;
    readonly art: readonly [string, string];
    /** How to get started, ending with the seed file to pick, if there is one. */
    readonly hint: string;
    readonly file: string | null;
    readonly cta: string;
    readonly emptyRecent: string;
  };

  const banners: ReadonlyArray<Banner> = [
    {
      id: 'mm3d',
      kind: 'mm3d',
      title: "Majora's Mask 3D",
      badge: 'Azahar',
      art: ['ocarina', 'deku-mask'],
      hint: "Turn on Azahar's RPC server, then pick the seed's",
      file: 'code.ips',
      cta: 'Choose code.ips',
      emptyRecent: 'Seeds you open will show here.'
    },
    {
      id: 'solo',
      kind: 'recomp-solo',
      title: "Majora's Mask: Recompiled",
      badge: 'Solo',
      art: ['fierce-deity-mask', 'moon-tear'],
      hint: 'Generate a solo seed in game, then pick its',
      file: 'AP_…_solo.zip',
      cta: 'Choose seed zip',
      emptyRecent: 'Seeds you open will show here.'
    },
    {
      id: 'multi',
      kind: null,
      title: "Majora's Mask: Recompiled",
      badge: 'Multiworld',
      art: ['zora-mask', 'goron-mask'],
      hint: 'Join an Archipelago server with its address and your slot name.',
      file: null,
      cta: 'Coming later',
      emptyRecent: 'Saved rooms will show here.'
    }
  ];

  /**
   * Opens a kind's file picker, and leaves this screen if a seed was chosen.
   *
   * @param kind - The kind of session.
   */
  const choose = async (kind: SessionKind) => {
    if (await window.api.chooseSeed(kind)) onopened();
  };

  /**
   * Opens a recent session, or goes back to it if it's the one open and healthy.
   *
   * @param session - The recent session.
   */
  const resume = async (session: SessionChoice) => {
    if (activeErrored || !sameSession(session, active)) await window.api.openSession(session);
    onopened();
  };

  const onkeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && onback) onback();
  };
</script>

<svelte:window {onkeydown} />

<div class="landing" style:--termina="url({termina})">
  <header>
    <h1>MM3D Randomizer Tracker</h1>
    {#if onback}
      <button class="back" onclick={onback} title="Esc">Back to tracker</button>
    {/if}
  </header>

  <div class="columns">
    {#each banners as banner (banner.id)}
      {@const kind = banner.kind}
      <section class="column {banner.id}" class:disabled={!kind}>
        <button class="poster" disabled={!kind} onclick={() => kind && choose(kind)}>
          <div class="art-bg"></div>
          <div class="scrim"></div>
          <div class="top">
            <div class="art">
              {#each banner.art as icon (icon)}<img src={icons[icon]} alt="" />{/each}
            </div>
            <span class="badge">{banner.badge}</span>
          </div>
          <div class="body">
            <h2>{banner.title}</h2>
            <p>
              {banner.hint}
              {#if banner.file}<code>{banner.file}</code>.{/if}
            </p>
            <span class="cta">{banner.cta}</span>
          </div>
        </button>

        <div class="recent">
          <h3>Recent</h3>
          {#each kind ? recent[kind] : [] as session (session.path)}
            {@const isActive = sameSession(session, active)}
            <button
              class="recent-item"
              class:active={isActive}
              aria-current={isActive ? 'true' : undefined}
              title={isActive ? `${session.path}\nOpen now` : session.path}
              onclick={() => resume(session)}
            >
              <span class="recent-name">{sessionLabel(session)}</span>
              {#if isActive}<span class="dot" aria-hidden="true"></span>{/if}
            </button>
          {:else}
            <p class="recent-empty">{banner.emptyRecent}</p>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</div>

<style>
  .landing {
    height: 100vh;
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 0 16px 16px;
    overflow: auto;
  }

  header {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 56px;
    border-bottom: 1px solid var(--line);
  }

  h1 {
    font-size: 16px;
    letter-spacing: 0.01em;
  }

  .back {
    padding: 5px 11px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
    font-size: 13px;
    font-weight: 600;
  }

  .back:hover {
    border-color: var(--moon);
    background: var(--surface-raised);
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    width: 100%;
    max-width: 1100px;
    /* Centered in the space under the header, on a window taller than the banners. */
    margin: auto;
  }

  @media (max-width: 720px) {
    .columns {
      grid-template-columns: 1fr;
    }
  }

  .column {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 14px;
    background: var(--surface);
    overflow: hidden;
  }

  .column.disabled {
    opacity: 0.65;
  }

  /* A tall banner over Termina's map, which opens the kind's file picker. */
  .poster {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 300px;
    padding: 18px;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: var(--surface);
    text-align: left;
    overflow: hidden;
  }

  .poster:disabled {
    cursor: default;
  }

  .art-bg,
  .scrim {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .art-bg {
    background-image: var(--termina);
    background-size: 260% auto;
    opacity: 0.36;
  }

  .mm3d .art-bg {
    background-position: 48% 36%;
    filter: saturate(1.15) sepia(0.24);
  }

  .solo .art-bg {
    background-position: 24% 64%;
    filter: saturate(1.2) hue-rotate(18deg);
  }

  .multi .art-bg {
    background-position: 64% 32%;
    filter: saturate(1.15) hue-rotate(92deg);
  }

  .mm3d .scrim {
    background: linear-gradient(
      180deg,
      rgba(244, 195, 90, 0.14) 0%,
      rgba(34, 28, 60, 0.72) 48%,
      rgba(24, 22, 50, 0.98) 100%
    );
  }

  .solo .scrim {
    background: linear-gradient(
      180deg,
      rgba(126, 114, 232, 0.22) 0%,
      rgba(30, 27, 64, 0.72) 48%,
      rgba(21, 20, 46, 0.98) 100%
    );
  }

  .multi .scrim {
    background: linear-gradient(
      180deg,
      rgba(111, 211, 138, 0.16) 0%,
      rgba(24, 40, 58, 0.74) 48%,
      rgba(21, 20, 46, 0.98) 100%
    );
  }

  .top,
  .body {
    position: relative;
  }

  .top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }

  .art {
    display: flex;
    align-items: flex-end;
  }

  .art img {
    width: 56px;
    height: 56px;
    object-fit: contain;
    filter: drop-shadow(0 6px 12px rgba(0, 0, 0, 0.55));
  }

  .art img + img {
    width: 34px;
    height: 34px;
    margin: 0 0 -2px -10px;
    opacity: 0.92;
  }

  .badge {
    padding: 2px 8px;
    border: 1px solid rgba(236, 232, 248, 0.16);
    border-radius: 999px;
    background: rgba(21, 20, 44, 0.72);
    font-size: 11px;
    font-weight: 600;
  }

  .body {
    margin-top: 22px;
  }

  h2 {
    margin-bottom: 5px;
    font-size: 17px;
    line-height: 1.25;
  }

  .body p {
    margin-bottom: 14px;
    color: var(--dim);
    font-size: 12.5px;
    line-height: 1.45;
  }

  code {
    padding: 1px 4px;
    border-radius: 4px;
    background: rgba(21, 20, 44, 0.78);
    color: var(--ink);
    font-size: 11.5px;
    white-space: nowrap;
  }

  .cta {
    display: inline-block;
    padding: 6px 11px;
    border: 1px solid rgba(244, 195, 90, 0.38);
    border-radius: 7px;
    background: rgba(21, 20, 44, 0.72);
    color: var(--moon);
    font-size: 13px;
    font-weight: 600;
    transition:
      background 120ms ease,
      color 120ms ease;
  }

  .poster:not(:disabled):hover .cta,
  .poster:not(:disabled):focus-visible .cta {
    border-color: var(--moon);
    background: var(--moon);
    color: var(--night);
  }

  .disabled .cta,
  .disabled .badge {
    border-color: var(--line);
    color: var(--dim);
  }

  /* Each kind's recent sessions, to open again in one click. */
  .recent {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 10px;
    background: var(--well);
  }

  h3 {
    padding: 2px 6px 4px;
    color: var(--dim);
    font-size: 11.5px;
    font-weight: 600;
  }

  .recent-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 8px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    text-align: left;
  }

  .recent-item:hover {
    background: var(--surface-raised);
  }

  .recent-item.active {
    background: rgba(244, 195, 90, 0.1);
  }

  .recent-name {
    min-width: 0;
    overflow: hidden;
    font-size: 12.5px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .dot {
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--moon);
  }

  .recent-empty {
    padding: 6px;
    color: var(--dim);
    font-size: 12px;
    opacity: 0.75;
  }
</style>
