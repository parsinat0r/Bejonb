<script lang="ts">
  import { onMount } from 'svelte';
  import type { Tab } from '../state/navigation.svelte';
  import Icon from './Icon.svelte';
  import type { IconName } from './Icon.svelte';

  let { tab, overlayOpen, fabOnRight, onSelect, onAdd }: {
    tab: Tab;
    overlayOpen: boolean;
    fabOnRight: boolean;
    onSelect: (tab: Tab) => void;
    onAdd?: (trigger: HTMLElement) => void;
  } = $props();

  const destinations: { path: Tab; label: string; icon: IconName }[] = [
    { path: '/today', label: 'امروز', icon: 'today' },
    { path: '/calendar', label: 'تقویم', icon: 'calendar' },
    { path: '/plan', label: 'برنامه‌ریز', icon: 'plan' },
    { path: '/analytics', label: 'آمار', icon: 'analytics' },
  ];

  let chrome: HTMLDivElement;
  let hidden = false;
  let anchor = 0;

  function setHidden(next: boolean) {
    hidden = next;
    chrome?.style.setProperty('--dock-shift', next ? 'calc(100% + var(--dock-bottom))' : '0px');
  }

  $effect(() => {
    // Switching tabs and closing an overlay both reset the scroll baseline.
    if (tab && !overlayOpen) {
      anchor = Math.max(0, window.scrollY);
      setHidden(false);
    }
  });

  onMount(() => {
    let frame = 0;

    function update() {
      frame = 0;
      if (overlayOpen) return;

      const y = Math.max(0, window.scrollY);
      if (y === 0 || (hidden && anchor - y >= 14)) {
        anchor = y;
        setHidden(false);
      } else if (!hidden && y - anchor >= 14) {
        anchor = y;
        setHidden(true);
      } else {
        anchor = hidden ? Math.max(anchor, y) : Math.min(anchor, y);
      }
    }

    function onScroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  });

  function select(event: MouseEvent, path: Tab) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onSelect(path);
  }
</script>

<div class={["dock-chrome", { "fab-right": fabOnRight }]} bind:this={chrome}>
  <nav aria-label="ناوبری اصلی">
    {#each destinations as destination (destination.path)}
      <a href={destination.path} aria-current={tab === destination.path ? 'page' : undefined}
        onclick={(event) => select(event, destination.path)}>
        <Icon name={destination.icon} size={22} />
        <span class={tab === destination.path ? '' : 'sr-only'}>{destination.label}</span>
      </a>
    {/each}
  </nav>

  <button class="fab" data-tour="add" type="button" aria-label="افزودن وظیفه" onclick={(event) => onAdd?.(event.currentTarget)} disabled={!onAdd}>
    <Icon name="plus" size={26} />
  </button>
</div>

<style>
  .dock-chrome {
    position: fixed;
    z-index: 1;
    inset-block-end: var(--dock-bottom);
    inset-inline: max(12px, env(safe-area-inset-left), env(safe-area-inset-right));
    max-inline-size: 34rem;
    margin-inline: auto;
    display: flex;
    align-items: center;
    gap: 10px;
    transform: translateY(var(--dock-shift, 0px));
    transition: transform var(--dur-2) ease;
    pointer-events: none;
  }

  .dock-chrome:focus-within {
    transform: none;
  }

  nav {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 2px;
    block-size: var(--dock-height);
    padding-inline: 10px;
    min-inline-size: 0;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 35%, transparent);
    border-radius: 32px;
    background: var(--md-surface-container-high);
    box-shadow: 0 3px 10px rgb(0 0 0 / 0.16);
    pointer-events: auto;
  }

  a {
    flex: 0 0 auto;
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-inline-size: 48px;
    min-block-size: 48px;
    padding-inline: 11px;
    border-radius: 24px;
    color: var(--md-on-surface-variant);
    font: var(--type-label-l);
    text-decoration: none;
    white-space: nowrap;
    overflow: hidden;
    transition: padding 180ms ease;
  }

  a[aria-current='page'] {
    flex: 0 1 auto;
    padding-inline: 14px;
    background: var(--md-primary);
    color: var(--md-on-primary);
  }

  a[aria-current='page'] span {
    min-inline-size: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  @media (max-width: 359px) {
    nav {
      padding-inline: 6px;
    }

    a,
    a[aria-current='page'] {
      padding-inline: 8px;
    }

    a[aria-current='page'] span {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  a:focus-visible,
  button:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: 2px;
  }

  .fab {
    display: grid;
    place-items: center;
    flex: none;
    inline-size: 58px;
    block-size: 58px;
    border: 0;
    border-radius: 50%;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    box-shadow: 0 3px 6px rgb(0 0 0 / 0.2), 0 1px 3px rgb(0 0 0 / 0.14);
    pointer-events: auto;
    transition: transform 180ms ease, opacity 140ms ease;
  }

  .fab:active:not(:disabled) {
    transform: scale(0.94);
  }

  .fab:disabled {
    opacity: 0.7;
  }

  .fab-right .fab {
    order: -1;
  }
</style>
