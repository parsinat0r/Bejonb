<script lang="ts">
  import { formatGregorian } from '../../lib/domain/date/gregorian';
  import { formatHijri } from '../../lib/domain/date/hijri';
  import { officialHolidayTitle } from '../../lib/domain/date/holidays';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { CalendarDay } from '../../lib/domain/date/month-model';
  import { filterOccasions } from '../../lib/domain/date/occasions';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import type { CategoryFilter } from '../../lib/state/calendar-view.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import type { TodayOccurrence } from '../today/today-selectors';

  let { open, day, categories, rows, busy, error = '', returnFocus, onadd, onedit, ontoggle, onrowaction, onexport, onclose }: {
    open: boolean;
    day: CalendarDay | null;
    categories: CategoryFilter;
    rows: TodayOccurrence[];
    busy: boolean;
    error?: string;
    returnFocus: HTMLElement | null;
    onadd: (trigger: HTMLElement, item: StudyItem | null, date: IsoDate) => void;
    onedit: (trigger: HTMLElement, item: StudyItem, date: IsoDate) => void;
    ontoggle: (row: TodayOccurrence, date: IsoDate) => Promise<void>;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement, date: IsoDate) => void;
    onexport: (trigger: HTMLElement) => void;
    onclose: () => void;
  } = $props();

  const title = $derived(day ? formatJalali(day.date, 'long') : 'روز');
  const holiday = $derived(day ? officialHolidayTitle(day.date) : null);
  const occasions = $derived(day ? filterOccasions(day.occasions, categories) : []);
</script>

<Sheet {open} {title} {returnFocus} {onclose}>
  {#if day}
    <div class="day-body">
      <p class="day-meta">
        <span dir="ltr">{formatGregorian(day.date, 'compact-en')}</span>
        <span aria-hidden="true">·</span>
        <span>{formatHijri(day.date)}</span>
      </p>

      {#if error}
        <p class="day-error" role="alert">{error}</p>
      {/if}

      {#if holiday}
        <p class="day-holiday" role="status">تعطیل رسمی: {holiday}</p>
      {/if}

      <section class="day-section" aria-label="مناسبت‌ها">
        <h3>مناسبت‌ها</h3>
        {#if occasions.length === 0}
          <p class="day-empty">مناسبتی برای این روز نیست</p>
        {:else}
          <ul class="day-list">
            {#each occasions as occasion (occasion.id)}
              <li>
                <strong>{occasion.title}</strong>
                {#if occasion.subtitle}<span class="day-sub">{occasion.subtitle}</span>{/if}
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      <section class="day-section" aria-label="وظایف روز">
        <div class="day-tasks-head">
          <h3>وظایف</h3>
          <div class="day-actions">
            <button type="button" class="day-export" onclick={(event) => onexport(event.currentTarget)}>
              خروجی .ics
            </button>
            <button type="button" class="day-add" disabled={busy} onclick={(event) => onadd(event.currentTarget, null, day.date)}>
              افزودن وظیفه
            </button>
          </div>
        </div>
        {#if rows.length === 0}
          <p class="day-empty">وظیفه‌ای برای این روز ثبت نشده</p>
        {:else}
          <ul class="day-list">
            {#each rows as row (row.item.id + ':' + day.date)}
              <li class="day-task">
                <button type="button" class="day-task-toggle" disabled={busy} aria-label={row.done ? `برگرداندن ${row.item.title}` : `تکمیل وظیفه: ${row.item.title}`} onclick={() => ontoggle(row, day.date)}>
                  {row.done ? '✓' : '○'}
                </button>
                <button type="button" class={['day-task-title', { done: row.done }]} onclick={(event) => onedit(event.currentTarget, row.item, day.date)}>
                  {row.item.title}
                </button>
                <button type="button" class="day-task-del" disabled={busy} aria-label={`حذف ${row.item.title}`} onclick={(event) => onrowaction('delete', row, event.currentTarget, day.date)}>
                  حذف
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    </div>
  {/if}
</Sheet>

<style>
  .day-body { display: grid; gap: var(--space-4); padding-block-end: var(--space-4); }
  .day-meta { margin: 0; display: flex; flex-wrap: wrap; gap: var(--space-2); color: var(--md-on-surface-variant); font-size: 0.9rem; }
  .day-holiday, .day-error { margin: 0; padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); background: var(--md-error-container); color: var(--md-on-error-container); font-size: 0.88rem; }
  .day-section { display: grid; gap: var(--space-2); }
  .day-section h3 { margin: 0; font-size: 0.95rem; }
  .day-tasks-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .day-empty { margin: 0; color: var(--md-on-surface-variant); font-size: 0.88rem; }
  .day-list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
  .day-list li { display: grid; gap: 0.15rem; padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); background: var(--md-surface-container-low); }
  .day-sub { font-size: 0.8rem; color: var(--md-on-surface-variant); }
  .day-task { grid-template-columns: auto 1fr auto; align-items: center; gap: var(--space-2); }
  .day-add, .day-task-del, .day-task-toggle, .day-task-title { font: inherit; background: transparent; border: none; color: inherit; cursor: pointer; }
  .day-actions { display: flex; gap: var(--space-2); align-items: center; }
  .day-export { font: inherit; font-size: 0.82rem; min-block-size: var(--target-min); padding-inline: var(--space-3); border-radius: 999px; border: 1px solid var(--md-outline-variant); background: transparent; color: var(--md-on-surface); cursor: pointer; }
  .day-add { min-block-size: var(--target-min); padding-inline: var(--space-3); border-radius: 999px; background: var(--md-primary-container); color: var(--md-on-primary-container); font-size: 0.85rem; }
  .day-task-toggle { min-inline-size: var(--target-min); min-block-size: var(--target-min); }
  .day-task-title { text-align: start; min-block-size: var(--target-min); }
  .day-task-title.done { text-decoration: line-through; color: var(--md-on-surface-variant); }
  .day-task-del { color: var(--md-error); font-size: 0.82rem; min-block-size: var(--target-min); padding-inline: var(--space-2); }
</style>
