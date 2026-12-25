<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let {
    targetEl,
    stepIndex,
    totalSteps,
    copy,
    onnext,
    onprev,
    onskip,
  }: {
    targetEl: HTMLElement | null;
    stepIndex: number;
    totalSteps: number;
    copy: string;
    onnext: () => void;
    onprev: () => void;
    onskip: () => void;
  } = $props();

  let rect = $state<{ top: number; left: number; width: number; height: number } | null>(null);
  let rafId = 0;

  function measure() {
    if (!targetEl) { rect = null; return; }
    const b = targetEl.getBoundingClientRect();
    const pad = 8;
    const top = Math.max(4, b.top - pad);
    const left = Math.max(4, b.left - pad);
    const right = Math.min(window.innerWidth - 4, b.right + pad);
    const bottom = Math.min(window.innerHeight - 4, b.bottom + pad);
    rect = { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
  }

  function scheduleMeasure() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      measure();
    });
  }

  const placeBelow = $derived(
    rect ? rect.top + rect.height + 180 < window.innerHeight : true,
  );
  const cardStyle = $derived(
    rect
      ? placeBelow
        ? `top: ${Math.min(window.innerHeight - 170, rect.top + rect.height + 12)}px;`
        : `bottom: ${Math.min(window.innerHeight - 170, window.innerHeight - rect.top + 12)}px;`
      : 'bottom: 96px;',
  );

  onMount(() => {
    targetEl?.scrollIntoView({ block: 'center', behavior: 'instant' });
    measure();
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    return () => {
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure);
    };
  });

  $effect(() => {
    void targetEl;
    scheduleMeasure();
  });

  onDestroy(() => cancelAnimationFrame(rafId));
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onskip(); } }} />

<div class="spotlight-layer" role="dialog" aria-modal="true" aria-label="راهنمای بخش" dir="rtl">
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
    <p class="step-meta" aria-live="polite">
      مرحله {toPersianDigits(stepIndex + 1)} از {toPersianDigits(totalSteps)}
    </p>
    <p class="step-copy">{copy}</p>
    <div class="tour-actions">
      <button type="button" class="t-btn ghost" onclick={onskip}>رد کردن</button>
      <div class="t-nav">
        {#if stepIndex > 0}
          <button type="button" class="t-btn" onclick={onprev}>قبلی</button>
        {/if}
        <button type="button" class="t-btn primary" onclick={onnext}>
          {stepIndex >= totalSteps - 1 ? 'فهمیدم' : 'بعدی'}
        </button>
      </div>
    </div>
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
    max-inline-size: 328px;
    display: grid;
    gap: 10px;
    padding: 16px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    box-shadow: 0 8px 28px rgb(0 0 0 / 0.28);
  }
  .step-meta { margin: 0; font: var(--type-label-m); color: var(--md-primary); font-weight: 700; }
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
</style>
