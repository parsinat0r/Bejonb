<script lang="ts">
  import { weekDates } from '../lib/domain/date/gregorian';
  import type { IsoDate, StudyItem } from '../lib/domain/model';
  import { toPersianDigits } from '../lib/domain/text/digits';
  import { formatDuration } from '../lib/domain/text/duration';
  import { bidiIsolate } from '../lib/domain/text/bidi';
  import { app } from '../lib/state/app.svelte';
  import TodayHeader from './today/TodayHeader.svelte';
  import WeekMonth from './today/WeekMonth.svelte';
  import TodayAgenda from './today/TodayAgenda.svelte';
  import { todayNextItem, visibleToday } from './today/today-selectors';
  import type { TodayOccurrence } from './today/today-selectors';

  let { date, today, busy, onselect, onadd, onedit, ontoggle, onrowaction }: {
    date: IsoDate; today: IsoDate; busy: boolean;
    onselect: (date: IsoDate) => void; onadd: (trigger: HTMLElement) => void;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement) => void;
    ontoggle: (row: TodayOccurrence) => void;
  } = $props();

  let shield = $state<boolean | null>(null);
  const floorOnly = $derived(shield ?? app.preferences.floorShieldDefault);
  const items = $derived(app.items);
  const completions = $derived(app.completions);
  const agenda = $derived(visibleToday(items, completions, date));
  const all = $derived([...agenda.pending, ...agenda.completed]);
  const pending = $derived(floorOnly ? agenda.pending.filter(({ item }) => item.priority === 'P1') : agenda.pending);
  const completed = $derived(floorOnly ? agenda.completed.filter(({ item }) => item.priority === 'P1') : agenda.completed);
  const total = $derived(all.reduce((sum, { item }) => sum + item.estimatedMinutes, 0));
  const done = $derived(agenda.completed.reduce((sum, { item }) => sum + item.estimatedMinutes, 0));
  const ratio = $derived(total > 0 ? Math.min(1, done / total) : 0);
  const floor = $derived(all.filter(({ item }) => item.priority === 'P1'));
  const floorDone = $derived(floor.filter(({ done }) => done).length);
  const next = $derived(todayNextItem(pending.map(({ item }) => item), new Date(), date, completions));
  const otherDays = $derived(weekDates(date).filter((day) => day !== date && hasTasks(day)));

  function hasTasks(day: IsoDate): boolean {
    const rows = visibleToday(items, completions, day);
    return rows.pending.length + rows.completed.length > 0;
  }
</script>

<div class="today-view">
  <TodayHeader {date} {today} {onselect} {onadd} {busy} />
  <WeekMonth {date} {today} {onselect} {hasTasks} />

  <section class="hero" aria-label="نمای سریع امروز">
    <div class="progress-ring" role="progressbar" aria-label="پیشرفت وظایف" aria-valuenow={Math.round(ratio * 100)}>
      <svg viewBox="0 0 52 52" aria-hidden="true">
        <circle class="track" cx="26" cy="26" r="22" pathLength="100" />
        <circle class="value" cx="26" cy="26" r="22" pathLength="100" stroke-dasharray={`${ratio * 100} 100`} />
      </svg>
      <span>{toPersianDigits(Math.round(ratio * 100))}٪</span>
    </div>
    <div class="hero-copy">
      <strong>{formatDuration(done)}</strong>
      <span>از {formatDuration(total)}</span>
      <span>ضروری‌ها: {toPersianDigits(floorDone)} / {toPersianDigits(floor.length)}</span>
    </div>
    <button class="shell-action shield" type="button" aria-pressed={floorOnly}
      onclick={() => { shield = !floorOnly; }}>فقط ضروری‌ها</button>
  </section>

  {#if next}
    <section class="next-card">
      <div class="steps" role="img" aria-label="نقش گام‌های حرکت"></div>
      <h3>قدم بعدی</h3>
      <p>{bidiIsolate(next.title)}</p>
    </section>
  {/if}

  <TodayAgenda {pending} {completed} {busy} {ontoggle} {onedit} {onrowaction} {onadd} {onselect}
    shield={floorOnly} hasItems={all.length > 0} {otherDays} />
</div>

<style>
  .today-view { display: grid; gap: var(--space-4); }
  .hero {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-hero);
    background: radial-gradient(at 15% 0%, var(--md-primary-container), var(--md-surface-container-low) 70%);
  }
  .progress-ring {
    display: grid;
    place-items: center;
    flex: none;
    inline-size: 64px;
    block-size: 64px;
  }
  .progress-ring > * { grid-area: 1 / 1; }
  .progress-ring svg { inline-size: 100%; rotate: -90deg; }
  circle { fill: none; stroke-width: 4; }
  .track { stroke: var(--md-outline-variant); }
  .value { stroke: var(--md-primary); stroke-linecap: round; }
  .hero-copy { display: grid; flex: 1; min-inline-size: 0; }
  .hero-copy span { color: var(--md-on-surface-variant); }
  .shield[aria-pressed='true'] { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .next-card {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: grid;
    gap: var(--space-1);
    padding: var(--space-4);
    border-radius: var(--radius-card);
    background: var(--md-surface-container-high);
  }
  .next-card .steps {
    position: absolute;
    z-index: -1;
    inset-block-start: 0;
    inset-inline: 0;
    margin-inline: auto;
    opacity: 0.14;
  }
  h3, p { margin: 0; overflow-wrap: anywhere; }
  h3 { color: var(--md-primary); font-size: 0.95rem; }
</style>
