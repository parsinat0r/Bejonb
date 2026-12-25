<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { subjectProgress } from '../../lib/domain/engine/analytics';
  import { computeRhythm } from '../../lib/domain/engine/study-rhythm';
  import { analyzeWeek } from '../../lib/domain/engine/weekly-insight';
  import { app } from '../../lib/state/app.svelte';
  import { analyticsView } from '../../lib/state/analytics-view.svelte';
  import { pushTab } from '../../lib/state/navigation.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import ActivityHeatmap from './ActivityHeatmap.svelte';
  import FocusRhythm from './FocusRhythm.svelte';
  import MockResults from './MockResults.svelte';
  import SubjectProgressList from './SubjectProgressList.svelte';
  import WeeklyReflection from './WeeklyReflection.svelte';

  let { onstory }: { onstory: (date: string, trigger: HTMLElement, weekEnd: string) => void } = $props();

  function openWeekStory(trigger: HTMLElement) {
    const { weekEnd, today } = analyticsView;
    onstory(weekEnd > today ? today : weekEnd, trigger, weekEnd);
  }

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
  const completedCount = $derived(subjects.reduce((sum, r) => sum + r.completedCount, 0));
  const totalCount = $derived(subjects.reduce((sum, r) => sum + r.totalCount, 0));
  const completionRatio = $derived(totalCount > 0 ? Math.min(1, completedCount / totalCount) : 0);
  const hasAnySession = $derived(sessions.some((s) => s.deletedAt == null && s.durationMinutes > 0));
</script>

<section class="analytics" aria-label="آمار">
  <header class="head">
    <h2 class="route-heading">آمار</h2>
    <div class="week-nav">
      <button type="button" class="nav-disc" aria-label="هفته قبل" onclick={() => analyticsView.shiftWeek(-1)}>
        <Icon name="chevron-right" size={20} />
      </button>
      <span class="range tabular-time">{formatJalali(analyticsView.weekStart, 'short')} تا {formatJalali(analyticsView.weekEnd, 'short')}</span>
      <button type="button" class="nav-disc" aria-label="هفته بعد" onclick={() => analyticsView.shiftWeek(1)}>
        <Icon name="chevron-left" size={20} />
      </button>
    </div>
  </header>

  {#if !hasAnySession && completions.length === 0}
    <div class="empty-hero" role="status">
      <span class="empty-badge" aria-hidden="true"><Icon name="analytics" size={28} /></span>
      <p>هنوز جلسه‌ای ثبت نکردی</p>
      <button type="button" class="pill primary" onclick={() => pushTab('/today')}>رفتن به امروز</button>
    </div>
  {:else}
    <div class="summary-hero">
      <svg class="hero-clover" viewBox="0 0 100 100" aria-hidden="true">
        <path
          fill="currentColor"
          d="M50 6 C59 6 62 15 69 18 C76 21 85 17 89 24 C93 31 89 40 92 47 C95 54 95 62 89 69 C83 76 74 75 68 81 C62 87 57 94 50 94 C43 94 38 87 32 81 C26 75 17 76 11 69 C5 62 5 54 8 47 C11 40 7 31 11 24 C15 17 24 21 31 18 C38 15 41 6 50 6 Z"
        />
      </svg>
      <div class="hero-ring" aria-hidden="true">
        <svg viewBox="0 0 64 64">
          <circle class="hr-track" cx="32" cy="32" r="26" />
          <circle
            class="hr-fill"
            cx="32"
            cy="32"
            r="26"
            pathLength="100"
            stroke-dasharray="100"
            stroke-dashoffset={100 * (1 - completionRatio)}
          />
        </svg>
        <span class="tabular-time">{totalCount > 0 ? `${toPersianDigits(Math.round(completionRatio * 100))}٪` : '—'}</span>
      </div>
      <div class="hero-copy">
        <span class="hero-kicker">همه وظایف گروه‌ها</span>
        <strong class="hero-count tabular-time">{toPersianDigits(completedCount)} از {toPersianDigits(totalCount)} وظیفه</strong>
      </div>
      <button type="button" class="story-btn" onclick={(event) => openWeekStory(event.currentTarget)}>
        <Icon name="sparkles" size={16} />
        <span>داستان روز</span>
      </button>
    </div>

    <FocusRhythm bars={rhythm.last7DaysFocus} totalMinutes={rhythm.weekFocusTotalMinutes} />
    <ActivityHeatmap weeks={rhythm.heatmapWeeks} />
    <WeeklyReflection summary={reflection} />
    <SubjectProgressList rows={subjects} />
  {/if}

  <MockResults results={app.mocks} {today} />
</section>

<style>
  .analytics { display: grid; gap: 14px; padding-block-end: 6rem; }
  .head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .week-nav { display: flex; align-items: center; gap: 6px; padding: 4px; border-radius: 999px; background: var(--md-surface-container-low); }
  .nav-disc { inline-size: 36px; block-size: 36px; display: grid; place-items: center; border: none; border-radius: 50%; background: var(--md-surface-container-high); color: var(--md-on-surface); }
  .range { padding-inline: 6px; font: var(--type-label-m); color: var(--md-on-surface-variant); }

  .summary-hero {
    position: relative;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 18px;
    border-radius: var(--radius-hero);
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
  }
  .hero-clover {
    position: absolute;
    inset-inline-end: -24px;
    inset-block-start: -24px;
    inline-size: 152px;
    block-size: 152px;
    opacity: 0.09;
    transform: rotate(14deg);
    pointer-events: none;
  }
  .hero-ring { position: relative; inline-size: 64px; block-size: 64px; display: grid; place-items: center; flex: none; }
  .hero-ring > * { grid-area: 1 / 1; }
  .hero-ring svg { inline-size: 100%; block-size: 100%; rotate: -90deg; }
  .hero-ring circle { fill: none; stroke-width: 6; }
  .hr-track { stroke: color-mix(in srgb, var(--md-on-primary-container) 18%, transparent); }
  .hr-fill { stroke: var(--md-primary); stroke-linecap: round; }
  .hero-ring span { font: var(--type-label-m); font-weight: 700; }
  .hero-copy { position: relative; display: grid; gap: 2px; min-inline-size: 0; flex: 1; }
  .hero-kicker { font: var(--type-label-m); opacity: 0.85; }
  .hero-count { font: var(--type-title-l); font-weight: 700; }
  .story-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-block-size: 48px;
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-surface) 45%, transparent);
    color: var(--md-on-primary-container);
    font: var(--type-label-m);
    font-weight: 600;
    cursor: pointer;
    flex: none;
  }

  .pill { min-block-size: var(--target-min); padding-inline: 18px; border-radius: 999px; border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: var(--type-label-l); }
  .pill.primary { background: var(--md-primary); color: var(--md-on-primary); border-color: transparent; font-weight: 700; }
  .empty-hero { display: grid; gap: 12px; justify-items: center; padding: 28px 16px; border-radius: var(--radius-hero); background: var(--md-surface-container-low); text-align: center; }
  .empty-badge { inline-size: 64px; block-size: 64px; display: grid; place-items: center; border-radius: 50%; background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .empty-hero p { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
</style>
