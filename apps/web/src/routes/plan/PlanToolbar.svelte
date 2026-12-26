<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { Subject } from '../../lib/domain/model';
  import { app } from '../../lib/state/app.svelte';
  import { planFrames, planModes, planView, type PlanMode } from '../../lib/state/plan-view.svelte';
  import type { PlanFrame } from '../../lib/domain/engine/universal-plan';
  import Icon from '../../lib/ui/Icon.svelte';

  let { subjects, subjectId, ondate }: {
    subjects: Subject[]; subjectId: string | null; ondate: (trigger: HTMLElement) => void;
  } = $props();

  const modes: Record<PlanMode, string> = {
    LIST: 'فهرست',
    CALENDAR: 'ماه',
    KANBAN: 'برد',
    REVIEW: 'مرور',
  };
  const frames: Record<PlanFrame, string> = {
    TODAY: 'روز',
    WEEK: 'هفته',
    MONTH: 'ماه',
    ALL: 'همه',
  };
  const availableModes = $derived(
    app.webPreferences.reviewBoxEnabled ? planModes : planModes.filter((m) => m !== 'REVIEW'),
  );
  const canStep = $derived(planView.mode === 'CALENDAR' || planView.frame !== 'ALL');
  const isAway = $derived(planView.selectedDate !== planView.today);

  $effect(() => {
    if (app.repository && !app.webPreferences.reviewBoxEnabled && planView.mode === 'REVIEW') {
      planView.setMode('LIST');
    }
  });
</script>

<div class="toolbar">
  <div class="mode-seg" role="group" aria-label="نمای برنامه">
    {#each availableModes as mode (mode)}
      <button
        type="button"
        class="mode-btn"
        aria-pressed={planView.mode === mode}
        onclick={() => planView.setMode(mode)}
      >
        {modes[mode]}
      </button>
    {/each}
  </div>

  {#if planView.mode !== 'REVIEW'}
    <div class="date-group-row">
      <div class="date-stepper">
        <button type="button" class="step-btn" aria-label="بازه قبل" disabled={!canStep} onclick={() => planView.stepRange(-1)}>
          <Icon name="chevron-right" size={20} />
        </button>
        <button type="button" class="date-pill" aria-label={`تاریخ برنامه، ${formatJalali(planView.selectedDate, 'long')}`} onclick={(event) => ondate(event.currentTarget)}>
          <Icon name="calendar" size={16} />
          <span>{formatJalali(planView.selectedDate, 'long')}</span>
        </button>
        <button type="button" class="step-btn" aria-label="بازه بعد" disabled={!canStep} onclick={() => planView.stepRange(1)}>
          <Icon name="chevron-left" size={20} />
        </button>
      </div>

      <label class="group-filter">
        <span class="sr-only">فیلتر گروه</span>
        <select aria-label="فیلتر گروه" value={subjectId ?? ''}
          onchange={(event) => planView.setSubject(event.currentTarget.value || null)}>
          <option value="">همه گروه‌ها</option>
          {#each subjects as subject (subject.id)}<option value={subject.id}>{subject.name}</option>{/each}
        </select>
      </label>
    </div>

    {#if planView.mode !== 'CALENDAR'}
      <div class="frame-row">
        <div class="frame-pills" role="group" aria-label="بازه زمانی">
          {#each planFrames as frame (frame)}
            <button
              type="button"
              class="frame-btn"
              aria-pressed={planView.frame === frame}
              onclick={() => planView.setFrame(frame)}
            >
              {frames[frame]}
            </button>
          {/each}
        </div>
        {#if isAway}
          <button type="button" class="today-reset" onclick={() => planView.setDate(planView.today)}>
            امروز
          </button>
        {/if}
      </div>
    {:else if isAway}
      <div class="frame-row">
        <button type="button" class="today-reset" onclick={() => planView.setDate(planView.today)}>
          بازگشت به امروز
        </button>
      </div>
    {/if}
  {/if}
</div>

<style>
  .toolbar {
    display: grid;
    gap: 8px;
    padding: 10px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  .mode-seg {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: var(--md-surface-container);
  }
  .mode-btn {
    flex: 1;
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
  .mode-btn[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font-weight: 700;
  }
  .date-group-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .date-stepper {
    display: flex;
    align-items: center;
    gap: 2px;
    flex: 1 1 auto;
    min-inline-size: 0;
    border-radius: 999px;
    background: var(--md-surface-container);
  }
  .step-btn {
    display: grid;
    place-items: center;
    flex: none;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--md-on-surface-variant);
    cursor: pointer;
  }
  .step-btn:disabled { opacity: 0.35; }
  .date-pill {
    flex: 1;
    min-inline-size: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-block-size: 48px;
    padding-inline: 6px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
  }
  .group-filter { flex: 0 1 7.5rem; min-inline-size: 0; }
  .group-filter select {
    inline-size: 100%;
    min-block-size: 48px;
    padding-inline: 10px;
    border-radius: 999px;
    font: var(--type-label-m);
    background: var(--md-surface-container);
  }
  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .frame-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .frame-pills {
    flex: 1;
    display: flex;
    gap: 4px;
  }
  .frame-btn {
    flex: 1;
    min-block-size: 48px;
    padding-inline: 6px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 55%, transparent);
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface-variant);
    font: var(--type-label-m);
    cursor: pointer;
  }
  .frame-btn[aria-pressed='true'] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
    border-color: transparent;
    font-weight: 700;
  }
  .today-reset {
    min-block-size: 48px;
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--type-label-m);
    font-weight: 600;
    cursor: pointer;
  }
</style>
