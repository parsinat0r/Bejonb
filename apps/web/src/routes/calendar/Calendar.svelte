<script lang="ts">
  import { formatGregorian, gregorianParts } from '../../lib/domain/date/gregorian';
  import { formatHijri, hijriParts } from '../../lib/domain/date/hijri';
  import { formatJalali, jalaliParts } from '../../lib/domain/date/jalali';
  import { monthDays } from '../../lib/domain/date/month-model';
  import { effectiveAgendaItems } from '../../lib/domain/engine/plan-projection';
  import { occursOn } from '../../lib/domain/engine/recurrence';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import { app } from '../../lib/state/app.svelte';
  import { calendarView } from '../../lib/state/calendar-view.svelte';
  import { visibleToday, type TodayOccurrence } from '../today/today-selectors';
  import CalendarHeader from './CalendarHeader.svelte';
  import DaySheet from './DaySheet.svelte';
  import MonthGrid from './MonthGrid.svelte';

  let { busy = false, error = '', active = true, openEditor, toggle, rowAction }: {
    busy?: boolean;
    error?: string;
    active?: boolean;
    openEditor: (trigger: HTMLElement, item: StudyItem | null, date: IsoDate) => void;
    toggle: (row: TodayOccurrence, date: IsoDate) => Promise<void>;
    rowAction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement, date: IsoDate) => void;
  } = $props();

  let sheetOpen = $state(false);
  let sheetTrigger = $state<HTMLElement | null>(null);

  $effect(() => {
    if (!active) return;
    void calendarView.hydrateSystem();
    calendarView.refreshToday();
    const refresh = () => { if (!document.hidden) calendarView.refreshToday(); };
    const timer = window.setInterval(() => calendarView.refreshToday(), 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  });

  const days = $derived(monthDays(calendarView.system, calendarView.year, calendarView.month, calendarView.today));
  const todayParts = $derived(
    calendarView.system === 'gregorian'
      ? gregorianParts(calendarView.today)
      : calendarView.system === 'hijri'
        ? hijriParts(calendarView.today)
        : jalaliParts(calendarView.today),
  );
  const isAway = $derived(
    calendarView.selectedDate !== calendarView.today
    || calendarView.year !== todayParts.year
    || calendarView.month !== todayParts.month,
  );
  const activeItems = $derived(effectiveAgendaItems({
    plan: app.activePlan,
    items: app.items,
    completions: app.completions,
    overrides: Object.values(app.dayOverrides),
    today: calendarView.today,
  }));

  const taskCounts = $derived.by(() => {
    const counts = new Map<IsoDate, number>();
    for (const day of days) {
      const count = activeItems.filter((item) => occursOn(item, day.date)).length;
      if (count > 0) counts.set(day.date, count);
    }
    return counts;
  });

  const selectedDay = $derived(
    days.find((d) => d.date === calendarView.selectedDate) ?? null,
  );

  const dayRows = $derived.by(() => {
    const { pending, completed } = visibleToday(activeItems, app.completions, calendarView.selectedDate);
    return [...pending, ...completed];
  });

  function openDay(date: IsoDate, trigger: HTMLElement) {
    calendarView.selectDate(date);
    sheetTrigger = trigger;
    sheetOpen = true;
  }
</script>

<section class="calendar-route" aria-label="تقویم">
  <CalendarHeader
    system={calendarView.system}
    year={calendarView.year}
    month={calendarView.month}
    {isAway}
    onshift={calendarView.shiftMonth}
    ontoday={calendarView.goToday}
  />

  <div class="today-anchor" data-tour="anchor" aria-label="تاریخ امروز">
    <div class="anchor-dates">
      {#if calendarView.system === 'gregorian'}
        <strong class="anchor-primary" dir="ltr">{formatGregorian(calendarView.today, 'compact-en')}</strong>
        <div class="anchor-secondary">
          <span>امروز، {formatJalali(calendarView.today, 'long')}</span>
          <span aria-hidden="true">·</span>
          <span>{formatHijri(calendarView.today)}</span>
        </div>
      {:else if calendarView.system === 'hijri'}
        <strong class="anchor-primary">امروز، {formatHijri(calendarView.today)}</strong>
        <div class="anchor-secondary">
          <span>{formatJalali(calendarView.today, 'long')}</span>
          <span aria-hidden="true">·</span>
          <bdi dir="ltr">{formatGregorian(calendarView.today, 'compact-en')}</bdi>
        </div>
      {:else}
        <strong class="anchor-primary">امروز، {formatJalali(calendarView.today, 'long')}</strong>
        <div class="anchor-secondary">
          <bdi dir="ltr">{formatGregorian(calendarView.today, 'compact-en')}</bdi>
          <span aria-hidden="true">·</span>
          <span>{formatHijri(calendarView.today)}</span>
        </div>
      {/if}
    </div>
  </div>

  <MonthGrid
    {days}
    system={calendarView.system}
    selectedDate={calendarView.selectedDate}
    categories={calendarView.categories}
    {taskCounts}
    onselect={openDay}
    onshift={calendarView.shiftMonth}
  />
</section>

<DaySheet
  open={sheetOpen}
  day={selectedDay}
  categories={calendarView.categories}
  rows={dayRows}
  {busy}
  {error}
  returnFocus={sheetTrigger}
  onadd={openEditor}
  onedit={openEditor}
  ontoggle={toggle}
  onrowaction={rowAction}
  onclose={() => { sheetOpen = false; }}
/>

<style>
  .calendar-route { display: grid; gap: var(--space-3); padding-block-end: 6rem; }
  .today-anchor {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 14px;
    border-radius: var(--radius-control);
    background: var(--md-surface-container-low);
  }
  .anchor-dates { display: grid; gap: 2px; min-inline-size: 0; }
  .anchor-primary { font: var(--type-headline-s); font-size: 24px; line-height: 32px; font-weight: 700; color: var(--md-on-surface); }
  @media (max-width: 340px) {
    .anchor-primary { font-size: 22px; line-height: 30px; }
  }
  .anchor-secondary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font: var(--type-label-m);
    color: var(--md-on-surface-variant);
  }
  .anchor-secondary bdi { font-family: system-ui, sans-serif; font-variant-numeric: tabular-nums; }
</style>
