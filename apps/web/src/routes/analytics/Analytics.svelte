<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { subjectProgress } from '../../lib/domain/engine/analytics';
  import { computeRhythm } from '../../lib/domain/engine/study-rhythm';
  import { analyzeWeek } from '../../lib/domain/engine/weekly-insight';
  import { app } from '../../lib/state/app.svelte';
  import { analyticsView } from '../../lib/state/analytics-view.svelte';
  import { pushTab } from '../../lib/state/navigation.svelte';
  import ActivityHeatmap from './ActivityHeatmap.svelte';
  import FocusRhythm from './FocusRhythm.svelte';
  import MockResults from './MockResults.svelte';
  import SubjectProgressList from './SubjectProgressList.svelte';
  import WeeklyReflection from './WeeklyReflection.svelte';

  const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sessions = $derived(app.sessions);
  const items = $derived(app.items);
  const completions = $derived(Object.values(app.completions));
  const today = $derived(analyticsView.today);

  const rhythm = $derived(computeRhythm(analyticsView.weekEnd, sessions, items, completions, ZONE));
  const reflection = $derived(analyzeWeek(sessions, analyticsView.weekStart, analyticsView.weekEnd, ZONE));
  const subjects = $derived(
    subjectProgress(
      { plan: app.activePlan, items, completions: app.completions, overrides: Object.values(app.dayOverrides), today },
      app.subjects,
    ),
  );
  const hasAnySession = $derived(sessions.some((s) => s.deletedAt == null && s.durationMinutes > 0));
</script>

<section class="analytics" aria-label="آمار">
  <header class="head">
    <h2 class="route-heading">آمار</h2>
    <div class="week-nav">
      <button type="button" class="pill" onclick={() => analyticsView.shiftWeek(-1)}>هفته قبل</button>
      <span class="range">{formatJalali(analyticsView.weekStart, 'short')} تا {formatJalali(analyticsView.weekEnd, 'short')}</span>
      <button type="button" class="pill" onclick={() => analyticsView.shiftWeek(1)}>هفته بعد</button>
    </div>
  </header>

  {#if !hasAnySession && completions.length === 0}
    <div class="empty-hero" role="status">
      <p>هنوز جلسه‌ای ثبت نکردی</p>
      <button type="button" class="pill primary" onclick={() => pushTab('/today')}>رفتن به امروز</button>
    </div>
  {:else}
    <FocusRhythm bars={rhythm.last7DaysFocus} totalMinutes={rhythm.weekFocusTotalMinutes} />
    <ActivityHeatmap weeks={rhythm.heatmapWeeks} />
    <WeeklyReflection summary={reflection} />
    <SubjectProgressList rows={subjects} />
  {/if}

  <MockResults results={app.mocks} {today} />
</section>

<style>
  .analytics { display: grid; gap: var(--space-3); padding-block-end: 6rem; }
  .head { display: grid; gap: var(--space-2); }
  .week-nav { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .range { font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .pill { min-block-size: var(--target-min); padding-inline: var(--space-3); border-radius: 999px; border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: inherit; font-size: 0.82rem; }
  .pill.primary { background: var(--md-primary); color: var(--md-on-primary); border-color: transparent; font-weight: 600; }
  .empty-hero { display: grid; gap: var(--space-3); justify-items: center; padding: var(--space-5); border-radius: var(--radius-card); background: var(--md-surface-container-low); text-align: center; }
  .empty-hero p { margin: 0; color: var(--md-on-surface-variant); }
</style>
