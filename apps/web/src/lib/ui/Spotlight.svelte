<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let {
    targetEl,
    stepIndex,
    totalSteps,
    title = '',
    copy,
    onnext,
    onprev,
    onskip,
    onoptout,
  }: {
    targetEl: HTMLElement | null;
    stepIndex: number;
    totalSteps: number;
    title?: string;
    copy: string;
    onnext: () => void;
    onprev: () => void;
    onskip: () => void;
    onoptout?: () => void;
  } = $props();

  let rect = $state<{ top: number; left: number; width: number; height: number } | null>(null);
  let rafId = 0;
  let primaryBtn = $state<HTMLButtonElement>();
  let previousFocus: HTMLElement | null = null;

  function measure() {
    if (!targetEl || !targetEl.isConnected) { rect = null; return; }
    const b = targetEl.getBoundingClientRect();
    const pad = 8;
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const top = Math.max(4, b.top - pad);
    const left = Math.max(4, b.left - pad);
    const right = Math.min(vw - 4, b.right + pad);
    const bottom = Math.min(vh - 4, b.bottom + pad);
    rect = { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  }

  function scheduleMeasure() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      measure();
    });
  }

  const vh = $derived(typeof window !== 'undefined' ? (window.visualViewport?.height ?? window.innerHeight) : 844);
  const placeBelow = $derived(rect ? rect.top + rect.height + 210 < vh : true);
  const cardStyle = $derived(
    rect
      ? placeBelow
        ? `top: ${Math.min(vh - 200, rect.top + rect.height + 12)}px;`
        : `bottom: ${Math.min(vh - 200, vh - rect.top + 12)}px;`
      : 'bottom: 96px;',
  );

  onMount(() => {
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    targetEl?.scrollIntoView({ block: 'center', behavior: 'instant' });
    measure();
    primaryBtn?.focus({ preventScroll: true });
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.visualViewport?.addEventListener('resize', scheduleMeasure);
    return () => {
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure);
      window.visualViewport?.removeEventListener('resize', scheduleMeasure);
    };
  });

  $effect(() => {
    void targetEl;
    targetEl?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    scheduleMeasure();
  });

  onDestroy(() => {
    cancelAnimationFrame(rafId);
    if (previousFocus && previousFocus.isConnected) {
      previousFocus.focus({ preventScroll: true });
    }
  });
</script>

<svelte:window onkeydown={(e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    onskip();
  }
}} />

<div class="spotlight-layer" role="dialog" aria-modal="true" aria-label={title || 'راهنمای بخش'} dir="rtl">
  {#if rect}
    <div class="dim" style={`inset: 0 0 auto 0; height: ${rect.top}px`}></div>
    <div class="dim" style={`top: ${rect.top}px; left: 0; width: ${rect.left}px; height: ${rect.height}px`}></div>
    <div class="dim" style={`top: ${rect.top}px; left: ${rect.left + rect.width}px; right: 0; height: ${rect.height}px`}></div>
    <div class="dim" style={`top: ${rect.top + rect.height}px; left: 0; right: 0; bottom: 0`}></div>
    <div
      class="ring-box"
      style={`top: ${rect.top}px; left: ${rect.left}px; width: ${rect.width}px; height: ${rect.height}px`}
    ></div>
  {:else}
    <div class="dim" style="inset: 0"></div>
  {/if}

  <div class="tour-card" style={cardStyle}>
    <p class="step-meta tabular-fa" aria-live="polite">
      مرحلهٔ {toPersianDigits(stepIndex + 1)} از {toPersianDigits(totalSteps)}
    </p>
    {#if title}<h3 class="step-title">{title}</h3>{/if}
    <p class="step-copy">{copy}</p>
    <div class="tour-actions">
      <button type="button" class="t-btn ghost" onclick={onskip}>رد کردن</button>
      <div class="t-nav">
        {#if stepIndex > 0}
          <button type="button" class="t-btn" onclick={onprev}>قبلی</button>
        {/if}
        <button type="button" class="t-btn primary" bind:this={primaryBtn} onclick={onnext}>
          {stepIndex >= totalSteps - 1 ? 'فهمیدم' : 'بعدی'}
        </button>
      </div>
    </div>
    {#if onoptout}
      <button type="button" class="opt-out" onclick={onoptout}>دیگه راهنماها رو نشون نده</button>
    {/if}
  </div>
</div>

<style>
  .spotlight-layer { position: fixed; inset: 0; z-index: 9; pointer-events: auto; }
  .dim { position: fixed; background: rgba(0, 0, 0, 0.56); pointer-events: auto; }
  .ring-box {
    position: fixed;
    border: 2px solid var(--md-primary);
    border-radius: 16px;
    pointer-events: none;
    transition: transform 180ms ease;
  }
  .tour-card {
    position: fixed;
    inset-inline: 16px;
    margin-inline: auto;
    max-inline-size: 336px;
    max-block-size: min(50dvh, 320px);
    overflow: auto;
    display: grid;
    gap: 8px;
    padding: 16px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    box-shadow: 0 8px 28px rgb(0 0 0 / 0.28);
  }
  .step-meta { margin: 0; font: var(--type-label-m); color: var(--md-primary); font-weight: 700; }
  .step-title { margin: 0; font: var(--type-title-s); font-weight: 700; }
  .step-copy { margin: 0; font: var(--type-body-m); line-height: 1.5; }
  .tour-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .t-nav { display: flex; gap: 6px; }
  .t-btn {
    min-block-size: 48px;
    padding-inline: 14px;
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: var(--md-surface-container);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .t-btn.ghost { border-color: transparent; background: transparent; color: var(--md-on-surface-variant); }
  .t-btn.primary { border-color: transparent; background: var(--md-primary); color: var(--md-on-primary); font-weight: 700; }
  .opt-out {
    justify-self: start;
    min-block-size: 48px;
    padding-inline: 6px;
    border: 0;
    background: transparent;
    color: var(--md-on-surface-variant);
    font: var(--type-label-m);
    text-decoration: underline;
    cursor: pointer;
  }
</style>
