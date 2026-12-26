<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { app } from '../../lib/state/app.svelte';
  import { planView } from '../../lib/state/plan-view.svelte';

  let { inboxCount = 0 }: { inboxCount?: number } = $props();

  const isAway = $derived(planView.selectedDate !== planView.today);
  const modeNames: Record<string, string> = { CALENDAR: 'نمای ماه', KANBAN: 'برد', REVIEW: 'جعبهٔ مرور' };

  $effect(() => {
    if (app.repository && !app.webPreferences.reviewBoxEnabled && planView.mode === 'REVIEW') {
      planView.setMode('LIST');
    }
  });
</script>

{#if planView.mode === 'LIST' && planView.frame === 'TODAY' && planView.section !== 'logbook'}
  <div class="sec-bar" role="group" aria-label="بخش‌های برنامه">
    <button type="button" class="sec-btn" aria-pressed={planView.section === 'day'} onclick={() => planView.setSection('day')}>
      {isAway ? 'روز انتخابی' : 'امروز'}
    </button>
    <button type="button" class="sec-btn" data-tour="upcoming" aria-pressed={planView.section === 'upcoming'} onclick={() => planView.setSection('upcoming')}>
      روزهای بعد
    </button>
    <button type="button" class="sec-btn" data-tour="inbox" aria-pressed={planView.section === 'inbox'} onclick={() => planView.setSection('inbox')}>
      <span>صندوق</span>{#if inboxCount > 0}<span class="cnt">{toPersianDigits(inboxCount)}</span>{/if}
    </button>
  </div>
{:else}
  <div class="ctx-bar">
    <span class="ctx-label">
      {planView.section === 'logbook' && planView.mode === 'LIST'
        ? 'انجام‌شده‌ها'
        : modeNames[planView.mode] ?? (planView.frame === 'WEEK' ? 'فهرست هفته' : planView.frame === 'MONTH' ? 'فهرست ماه' : 'همه وظایف')}
    </span>
    <button type="button" class="ctx-back" onclick={() => { planView.setFrame('TODAY'); planView.setSection('day'); }}>
      برگشت به فهرست
    </button>
  </div>
{/if}

<style>
  .sec-bar {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: var(--md-surface-container-low);
  }
  .sec-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-block-size: 48px;
    padding-inline: 8px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface-variant);
    font: var(--type-label-l);
    cursor: pointer;
    transition: background-color 160ms ease, color 160ms ease;
  }
  .sec-btn[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font-weight: 700;
  }
  .cnt {
    font-size: 12px;
    padding: 1px 6px;
    border-radius: 999px;
    background: color-mix(in srgb, currentColor 12%, transparent);
  }
  .ctx-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 12px;
    border-radius: var(--radius-control);
    background: var(--md-surface-container-low);
  }
  .ctx-label { font: var(--type-label-l); color: var(--md-on-surface); font-weight: 600; }
  .ctx-back {
    min-block-size: 48px;
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-primary);
    font: var(--type-label-m);
    font-weight: 600;
    cursor: pointer;
  }
</style>
