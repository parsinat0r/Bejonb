<script lang="ts">
  import { formatGregorian } from '../../lib/domain/date/gregorian';
  import { formatHijri } from '../../lib/domain/date/hijri';
  import { officialHolidayTitle } from '../../lib/domain/date/holidays';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { CalendarDay } from '../../lib/domain/date/month-model';
  import { filterOccasions } from '../../lib/domain/date/occasions';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import type { CategoryFilter } from '../../lib/state/calendar-view.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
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

<Sheet {open} fit {title} {returnFocus} {onclose}>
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
          <ul class="occ-timeline">
            {#each occasions as occasion (occasion.id)}
              <li class="occ-item">
                <span class="occ-dot" aria-hidden="true"></span>
                <div class="occ-copy">
                  <strong>{occasion.title}</strong>
                  {#if occasion.subtitle}<span class="day-sub">{occasion.subtitle}</span>{/if}
                </div>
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
              <Icon name="download" size={16} />
              <span>خروجی .ics</span>
            </button>
            <button type="button" class="day-add" disabled={busy} onclick={(event) => onadd(event.currentTarget, null, day.date)}>
              <Icon name="plus" size={16} />
              <span>افزودن وظیفه</span>
            </button>
          </div>
        </div>
        {#if rows.length === 0}
          <p class="day-empty">وظیفه‌ای برای این روز ثبت نشده</p>
        {:else}
          <ul class="day-list joined-tasks">
            {#each rows as row (row.item.id + ':' + day.date)}
              <li class={['day-task', { 'is-done': row.done }]}>
                <button type="button" class="day-task-toggle" disabled={busy} aria-label={row.done ? `برگرداندن ${row.item.title}` : `تکمیل وظیفه: ${row.item.title}`} onclick={() => ontoggle(row, day.date)}>
                  <Icon name={row.done ? 'check-circle' : 'radio-unchecked'} size={20} />
                </button>
                <button type="button" class={['day-task-title', { done: row.done }]} onclick={(event) => onedit(event.currentTarget, row.item, day.date)}>
                  {row.item.title}
                </button>
                <button type="button" class="day-task-del" disabled={busy} aria-label={`حذف ${row.item.title}`} onclick={(event) => onrowaction('delete', row, event.currentTarget, day.date)}>
                  <Icon name="trash" size={18} />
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
  .day-body { display: grid; gap: 16px; padding-block-end: 16px; }
  .day-meta { margin: 0; display: flex; flex-wrap: wrap; gap: 8px; color: var(--md-on-surface-variant); font: var(--type-body-m); }
  .day-holiday, .day-error { margin: 0; padding: 10px 14px; border-radius: var(--radius-control); background: var(--md-error-container); color: var(--md-on-error-container); font: var(--type-body-m); }
  .day-section { display: grid; gap: 8px; }
  .day-section h3 { margin: 0; font: var(--type-title-s); color: var(--md-primary); }
  .day-tasks-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .day-empty { margin: 0; color: var(--md-on-surface-variant); font: var(--type-body-m); }
  .occ-timeline { list-style: none; margin: 0; padding: 0; display: grid; gap: 0; }
  .occ-item {
    position: relative;
    display: flex;
    gap: 14px;
    padding-block: 8px;
  }
  .occ-item:not(:last-child)::before {
    content: '';
    position: absolute;
    inset-inline-start: 4px;
    inset-block-start: 20px;
    inset-block-end: -8px;
    inline-size: 2px;
    background: color-mix(in srgb, var(--md-outline-variant) 55%, transparent);
  }
  .occ-dot {
    inline-size: 10px;
    block-size: 10px;
    margin-block-start: 5px;
    border-radius: 50%;
    background: var(--md-secondary);
    flex: none;
  }
  .occ-copy { display: grid; gap: 2px; min-inline-size: 0; }
  .occ-copy strong { font: var(--type-title-s); color: var(--md-on-surface); }
  .day-sub { font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .day-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .day-task {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 6px;
    padding: 4px 6px;
    border-radius: var(--radius-join-inner);
    background: var(--md-surface-container);
  }
  .day-task:first-child { border-start-start-radius: 18px; border-start-end-radius: 18px; }
  .day-task:last-child { border-end-start-radius: 18px; border-end-end-radius: 18px; }
  .day-task.is-done { background: var(--md-surface-container-low); }
  .day-add, .day-task-del, .day-task-toggle, .day-task-title { font: inherit; background: transparent; border: none; color: inherit; cursor: pointer; }
  .day-actions { display: flex; gap: 6px; align-items: center; }
  .day-export, .day-add {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border-radius: 999px;
    font: var(--type-label-l);
    cursor: pointer;
  }
  .day-export { border: 1px solid var(--md-outline-variant); background: transparent; color: var(--md-on-surface); }
  .day-add { border: 0; background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .day-task-toggle { display: grid; place-items: center; min-inline-size: var(--target-min); min-block-size: var(--target-min); color: var(--md-on-surface-variant); }
  .day-task.is-done .day-task-toggle { color: var(--md-primary); }
  .day-task-title { text-align: start; font: var(--type-title-m); min-block-size: var(--target-min); }
  .day-task-title.done { text-decoration: line-through; color: var(--md-on-surface-variant); }
  .day-task-del { display: grid; place-items: center; color: var(--md-error); min-inline-size: var(--target-min); min-block-size: var(--target-min); }
</style>
