<script lang="ts">
  import { monthDays } from '../../lib/domain/date/month-model';
  import { occursOn } from '../../lib/domain/engine/recurrence';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import { app } from '../../lib/state/app.svelte';
  import { calendarView } from '../../lib/state/calendar-view.svelte';
  import { visibleToday, type TodayOccurrence } from '../today/today-selectors';
  import CalendarHeader from './CalendarHeader.svelte';
  import DaySheet from './DaySheet.svelte';
  import MonthGrid from './MonthGrid.svelte';
  import OccasionLegend from './OccasionLegend.svelte';

  let { busy = false, openEditor, toggle, rowAction }: {
    busy?: boolean;
    openEditor: (trigger: HTMLElement, item: StudyItem | null, date: IsoDate) => void;
    toggle: (row: TodayOccurrence, date: IsoDate) => Promise<void>;
    rowAction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement, date: IsoDate) => void;
  } = $props();

  let sheetOpen = $state(false);
  let sheetTrigger = $state<HTMLElement | null>(null);

  const days = $derived(monthDays(calendarView.system, calendarView.year, calendarView.month, calendarView.today));
  const activeItems = $derived(app.items.filter((item) => !item.isArchived && item.deletedAt === null));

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
    onsystem={calendarView.setSystem}
    onshift={calendarView.shiftMonth}
    ontoday={calendarView.goToday}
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
  returnFocus={sheetTrigger}
  onadd={openEditor}
  onedit={openEditor}
  ontoggle={toggle}
  onrowaction={rowAction}
  onclose={() => { sheetOpen = false; }}
/>

<style>
  .calendar-route { display: grid; gap: var(--space-3); padding-block-end: 6rem; }
</style>
