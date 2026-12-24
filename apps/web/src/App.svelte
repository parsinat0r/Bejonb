<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { app } from './lib/state/app.svelte';
  import { closeOverlay, installNavigation, nav, openOverlay, pushTab, tabs } from './lib/state/navigation.svelte';
  import type { Overlay, Tab } from './lib/state/navigation.svelte';
  import Dock from './lib/ui/Dock.svelte';
  import Icon from './lib/ui/Icon.svelte';
  import RouteBoundary from './lib/ui/RouteBoundary.svelte';
  import Today from './routes/Today.svelte';

  const loaders = {
    '/calendar': () => import('./routes/Calendar.svelte'),
    '/plan': () => import('./routes/Plan.svelte'),
    '/analytics': () => import('./routes/Analytics.svelte'),
  };

  const overlayTitles: Record<Exclude<Overlay, null>, string> = {
    settings: 'تنظیمات',
    focus: 'تمرکز',
    story: 'داستان مطالعه',
  };

  let pager: HTMLDivElement;
  let settingsButton: HTMLButtonElement;
  let closeButton: HTMLButtonElement;
  let opener: HTMLElement | null = null;
  let previousTab: Tab = '/today';
  let previousOverlay: Overlay = null;

  function movePager(tab: Tab, smooth = false) {
    pager.scrollTo({
      left: -tabs.indexOf(tab) * pager.clientWidth,
      behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant',
    });
  }

  function showSettings() {
    opener = settingsButton;
    openOverlay('settings');
  }

  function onKeydown(event: KeyboardEvent) {
    if (nav.overlay && event.key === 'Escape') {
      event.preventDefault();
      closeOverlay();
    }
  }

  onMount(() => {
    const stop = installNavigation((tab, overlay, change) => {
      if (change === 'initial' || tab !== previousTab) {
        movePager(tab, change === 'tab');
      }
      if (overlay && !previousOverlay) {
        const active = document.activeElement;
        opener ??= active instanceof HTMLElement ? active : null;
        void tick().then(() => { if (nav.overlay) closeButton?.focus({ preventScroll: true }); });
      } else if (!overlay && previousOverlay) {
        const target = opener;
        opener = null;
        void tick().then(() => target?.focus({ preventScroll: true }));
      }
      previousTab = tab;
      previousOverlay = overlay;
    });

    const onResize = () => movePager(nav.tab);
    const viewport = window.visualViewport;
    const updateKeyboardInset = () => {
      const inset = viewport?.scale === 1
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
        : 0;
      document.documentElement.style.setProperty('--keyboard-inset', `${inset}px`);
    };

    window.addEventListener('resize', onResize);
    viewport?.addEventListener('resize', updateKeyboardInset);
    viewport?.addEventListener('scroll', updateKeyboardInset);
    updateKeyboardInset();
    return () => {
      stop();
      window.removeEventListener('resize', onResize);
      viewport?.removeEventListener('resize', updateKeyboardInset);
      viewport?.removeEventListener('scroll', updateKeyboardInset);
      document.documentElement.style.removeProperty('--keyboard-inset');
    };
  });
</script>

<svelte:window onkeydown={onKeydown} />

<Icon name="sprite" />

<div inert={nav.overlay !== null}>
  <main class="app-shell" lang="fa" dir="rtl">
    <header class="shell-header">
      <div class="brand">
        <img class="brand-mark" src="/icons/logo-128.webp" alt="" width="64" height="64" />
        <div class="brand-copy">
          <h1>بجنب</h1>
          <p>برنامه‌ریزی روزانه، تمرکز و مرور</p>
        </div>
      </div>
      <button class="shell-action" type="button" aria-label="تنظیمات" bind:this={settingsButton} onclick={showSettings}>
        <Icon name="settings" />
      </button>
    </header>

    <div class="tab-pager" bind:this={pager}>
      {#each tabs as tab (tab)}
        <section class="tab-panel" inert={nav.tab !== tab}>
          {#if nav.tab === tab}
            {#if tab === '/today'}
              <RouteBoundary><Today /></RouteBoundary>
            {:else}
              <RouteBoundary load={loaders[tab]} />
            {/if}
          {/if}
        </section>
      {/each}
    </div>
  </main>

  <Dock tab={nav.tab} overlayOpen={nav.overlay !== null} fabOnRight={app.preferences.fabOnRight} onSelect={pushTab} />
</div>

{#if nav.overlay}
  <div class="shell-overlay" role="dialog" aria-modal="true" aria-labelledby="overlay-title">
    <header class="shell-header">
      <h2 id="overlay-title" class="route-heading">{overlayTitles[nav.overlay]}</h2>
      <button class="shell-action" type="button" aria-label="بستن" bind:this={closeButton} onclick={closeOverlay}>
        <Icon name="close" />
      </button>
    </header>
  </div>
{/if}

<style>
  .shell-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .tab-pager {
    display: flex;
    overflow-x: hidden;
  }

  .tab-panel {
    flex: 0 0 100%;
    min-inline-size: 0;
  }

  .shell-overlay {
    position: fixed;
    z-index: 2;
    inset: 0;
    overflow: auto;
    overscroll-behavior: contain;
    padding-block-start: max(var(--space-6), env(safe-area-inset-top));
    padding-block-end: max(var(--space-6), env(safe-area-inset-bottom), var(--keyboard-inset, 0px));
    padding-inline: max(var(--space-6), env(safe-area-inset-left), env(safe-area-inset-right));
    background: var(--md-background);
    color: var(--md-on-background);
  }
</style>
