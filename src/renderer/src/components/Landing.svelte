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
          <div class="recent-list">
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
                <span class="recent-tail" aria-hidden="true">
                  {#if isActive}<span class="dot"></span>{/if}
                  <svg class="chevron" viewBox="0 0 16 16"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
                </span>
              </button>
            {:else}
              <p class="recent-empty">{banner.emptyRecent}</p>
            {/each}
          </div>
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
    gap: 8px;
    padding: 0 16px 16px;
    overflow: auto;
  }

  header {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    width: 100%;
    max-width: 1920px;
    height: 56px;
    margin: 0 auto;
  }

  h1 {
    font-size: 16px;
    letter-spacing: 0.01em;
  }

  .back {
    padding: 6px 13px;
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
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(14px, 1.3vw, 20px);
    width: 100%;
    max-width: 1920px;
    max-height: 980px;
    /* Centered on ultra-wide or very tall screens, filling the window at normal desktop sizes. */
    margin: auto;
  }

  @media (max-width: 720px) {
    .columns {
      flex: none;
      max-height: none;
      grid-template-columns: 1fr;
    }
  }

  .column {
    min-height: 0;
    display: flex;
    flex-direction: column;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--surface);
    overflow: hidden;
  }

  .column.disabled {
    opacity: 0.65;
  }

  /* A tall banner over Termina's map, which opens the kind's file picker. */
  .poster {
    position: relative;
    flex: 1.05;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 280px;
    padding: clamp(22px, 2vw, 32px);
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
    background-size: 240% auto;
    opacity: 0.42;
  }

  .mm3d .art-bg {
    background-position: 50% 44%;
    filter: saturate(1.15) sepia(0.24);
  }

  .solo .art-bg {
    background-position: 26% 72%;
    filter: saturate(1.2) hue-rotate(18deg);
  }

  .multi .art-bg {
    background-position: 74% 38%;
    filter: saturate(1.15) hue-rotate(92deg);
  }

  .mm3d .scrim {
    background: linear-gradient(
      180deg,
      rgba(244, 195, 90, 0.14) 0%,
      rgba(34, 28, 60, 0.68) 46%,
      rgba(24, 22, 50, 0.98) 100%
    );
  }

  .solo .scrim {
    background: linear-gradient(
      180deg,
      rgba(126, 114, 232, 0.22) 0%,
      rgba(30, 27, 64, 0.68) 46%,
      rgba(21, 20, 46, 0.98) 100%
    );
  }

  .multi .scrim {
    background: linear-gradient(
      180deg,
      rgba(111, 211, 138, 0.16) 0%,
      rgba(24, 40, 58, 0.7) 46%,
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
    gap: 12px;
  }

  .art {
    display: flex;
    align-items: flex-end;
  }

  .art img {
    width: clamp(64px, 5vw, 88px);
    height: clamp(64px, 5vw, 88px);
    object-fit: contain;
    filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.55));
  }

  .art img + img {
    width: clamp(38px, 3vw, 54px);
    height: clamp(38px, 3vw, 54px);
    margin: 0 0 -2px -12px;
    opacity: 0.92;
  }

  .badge {
    padding: 4px 11px;
    border: 1px solid rgba(236, 232, 248, 0.18);
    border-radius: 999px;
    background: rgba(21, 20, 44, 0.72);
    font-size: 12.5px;
    font-weight: 600;
  }

  .body {
    margin-top: 24px;
  }

  h2 {
    margin-bottom: 8px;
    font-size: clamp(20px, 1.55vw, 26px);
    letter-spacing: -0.015em;
    line-height: 1.2;
  }

  .body p {
    max-width: 54ch;
    margin-bottom: 20px;
    color: var(--dim);
    font-size: clamp(13.5px, 0.95vw, 15px);
    line-height: 1.5;
  }

  code {
    padding: 1px 5px;
    border-radius: 4px;
    background: rgba(21, 20, 44, 0.78);
    color: var(--ink);
    font-size: 0.9em;
    white-space: nowrap;
  }

  .cta {
    display: inline-block;
    padding: 9px 16px;
    border: 1px solid rgba(244, 195, 90, 0.42);
    border-radius: 9px;
    background: rgba(21, 20, 44, 0.72);
    color: var(--moon);
    font-size: 14px;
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
    min-height: 180px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px 14px 16px;
    background: var(--well);
  }

  h3 {
    flex: none;
    padding: 2px 10px 4px;
    color: var(--dim);
    font-size: 12.5px;
    font-weight: 600;
  }

  .recent-list {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    overflow-y: auto;
  }

  /* Each row is a button to reopen that session, so it looks like one even without hovering. */
  .recent-item {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    width: 100%;
    padding: 9px 10px 9px 12px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
    text-align: left;
  }

  .recent-item:hover {
    border-color: var(--moon);
    background: var(--surface-raised);
  }

  .recent-item.active {
    border-color: rgba(244, 195, 90, 0.45);
    background: rgba(244, 195, 90, 0.1);
  }

  .recent-item.active:hover {
    border-color: var(--moon);
    background: rgba(244, 195, 90, 0.16);
  }

  .recent-name {
    min-width: 0;
    overflow: hidden;
    font-size: 13.5px;
    font-weight: 500;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .recent-tail {
    flex: none;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--moon);
  }

  .chevron {
    width: 14px;
    height: 14px;
    fill: none;
    stroke: var(--dim);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .recent-item:hover .chevron,
  .recent-item.active .chevron {
    stroke: var(--moon);
  }

  .recent-empty {
    padding: 8px 10px;
    color: var(--dim);
    font-size: 13.5px;
    opacity: 0.75;
  }
</style>
