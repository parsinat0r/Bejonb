<script lang="ts">
  import { untrack } from 'svelte';
  import { addDays, weekdayIso } from '../../lib/domain/date/gregorian';
  import { formatJalali, jalaliParts, jalaliToIso, monthLength } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import { toAsciiDigits, toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';

  interface Props { value: IsoDate | null; today: IsoDate; required?: boolean; onpick: (date: IsoDate | null) => void; }
  let { value, today, onpick, required = false }: Props = $props();
  const dayLabels = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

  let view = $state(untrack(() => jalaliParts(value ?? today)));
  const errorId = $props.id();
  let text = $state(untrack(() => value ? formatJalali(value, 'numeric') : ''));
  const selected = $derived(parseDate(text));
  const monthStart = $derived(jalaliToIso(view.year, view.month, 1));
  const leading = $derived((weekdayIso(monthStart) + 1) % 7);
  const days = $derived(Array.from({ length: leading + monthLength(view.year, view.month) },
    (_, index) => index < leading ? null : addDays(monthStart, index - leading)));

  function parseDate(input: string): IsoDate | null {
    const parts = /^(\d{4})[/-]?(\d{2})[/-]?(\d{2})$/.exec(toAsciiDigits(input.trim()));
    if (!parts || Number(parts[1]) < 1) return null;
    try {
      return jalaliToIso(Number(parts[1]), Number(parts[2]), Number(parts[3]));
    } catch {
      return null;
    }
  }

  function inputDate(value: string) {
    text = value;
    const parsed = parseDate(value);
    if (parsed) view = jalaliParts(parsed);
  }

  function shiftMonth(delta: number) {
    const index = view.year * 12 + view.month - 1 + delta;
    const year = Math.floor(index / 12);
    const month = (index % 12) + 1;
    try {
      jalaliToIso(year, month, 1);
      view = { year, month, day: 1 };
    } catch { /* The adjacent month is outside the ISO date range. */ }
  }
</script>

<form class="task-picker" onsubmit={(event) => { event.preventDefault(); if (selected) onpick(selected); }}>
  <label>تاریخ شمسی
    <input type="text" dir="ltr" inputmode="numeric" placeholder="۱۴۰۵/۰۱/۰۱" maxlength="10"
      autocomplete="off" value={text} oninput={(event) => inputDate(event.currentTarget.value)}
      aria-invalid={text !== '' && !selected} aria-describedby={text !== '' && !selected ? errorId : undefined} />
  </label>
  {#if text && !selected}<p class="invalid" id={errorId}>یک تاریخ شمسی معتبر وارد کن.</p>{/if}
  <nav class="month-nav" aria-label="ماه">
    <button class="shell-action" type="button" aria-label="ماه قبل" onclick={() => shiftMonth(-1)}>
      <Icon name="chevron-right" size={20} />
    </button>
    <span>{formatJalali(monthStart, 'long')}</span>
    <button class="shell-action" type="button" aria-label="ماه بعد" onclick={() => shiftMonth(1)}>
      <Icon name="chevron-left" size={20} />
    </button>
  </nav>
  <div class="month-grid">
    {#each dayLabels as day (day)}<span aria-hidden="true">{day}</span>{/each}
    {#each days as day, index (index)}
      {#if day}
        <button type="button" aria-label={formatJalali(day, 'long')} aria-pressed={day === selected}
          aria-current={day === today ? 'date' : undefined} onclick={() => { text = formatJalali(day, 'numeric'); }}>
          {toPersianDigits(index - leading + 1)}
        </button>
      {:else}
        <span aria-hidden="true"></span>
      {/if}
    {/each}
  </div>
  <div class="picker-actions">
    {#if !required}<button type="button" class="shell-action" onclick={() => onpick(null)}>بدون تاریخ (صندوق)</button>{/if}
    <button type="submit" class="shell-action confirm" disabled={!selected}>تایید</button>
  </div>
</form>

<style>
  .month-nav { display: flex; align-items: center; justify-content: space-between; text-align: center; }
  .month-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); text-align: center; }
  .month-grid button {
    min-block-size: var(--target-min);
    padding: 0;
    border: 0;
    border-radius: var(--radius-chip);
    background: transparent;
  }
  .month-grid button[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
  }
  .month-grid button:focus-visible { outline-offset: -2px; }
</style>
