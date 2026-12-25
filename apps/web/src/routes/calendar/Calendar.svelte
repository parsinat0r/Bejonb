<script lang="ts">
  import { monthDays } from '../../lib/domain/date/month-model';
  import { effectiveAgendaItems } from '../../lib/domain/engine/plan-projection';
  import { occursOn } from '../../lib/domain/engine/recurrence';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import { app } from '../../lib/state/app.svelte';
  import { calendarView } from '../../lib/state/calendar-view.svelte';
  import { visibleToday, type TodayOccurrence } from '../today/today-selectors';
  import CalendarHeader from './CalendarHeader.svelte';
  import CalendarSyncSheet from './CalendarSyncSheet.svelte';
  import DaySheet from './DaySheet.svelte';
  import MonthGrid from './MonthGrid.svelte';
  import OccasionLegend from './OccasionLegend.svelte';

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
  let syncOpen = $state(false);
  let syncTrigger = $state<HTMLElement | null>(null);

  $effect(() => {
    if (!active) return;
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

  const exportEvents = $derived(dayRows.map(({ item }) => ({
    id: item.id,
    title: item.title,
    localDate: calendarView.selectedDate,
    startTime: item.scheduledTime,
    durationMinutes: item.estimatedMinutes,
  })));

  function openDay(date: IsoDate, trigger: HTMLElement) {
    calendarView.selectDate(date);
    sheetTrigger = trigger;
    sheetOpen = true;
  }

  function openSync(trigger: HTMLElement) {
    syncTrigger = trigger;
    syncOpen = true;
  }
</script>

<section class="calendar-route" aria-label="تقویم">
  <CalendarHeader
    system={calendarView.system}
    year={calendarView.year}
    month={calendarView.month}
    onsystem={calendarView.setSystem}
    onshift={calendarView.shiftMonth}
    ontoday={calendarView.goToday}
    onexport={openSync}
  />

  <OccasionLegend categories={calendarView.categories} ontoggle={calendarView.toggleCategory} />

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
  onexport={openSync}
  onclose={() => { sheetOpen = false; }}
/>

<CalendarSyncSheet
  open={syncOpen}
  date={calendarView.selectedDate}
  events={exportEvents}
  returnFocus={syncTrigger}
  onclose={() => { syncOpen = false; }}
/>

<style>
  .calendar-route { display: grid; gap: var(--space-3); padding-block-end: 6rem; }
</style>
