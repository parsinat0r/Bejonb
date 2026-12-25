<script lang="ts">
  import { untrack } from 'svelte';
  import { isIsoDate } from '../../lib/domain/date/gregorian';
  import type { IsoDate, RecurrenceRule } from '../../lib/domain/model';
  import { toAsciiDigits, toPersianDigits } from '../../lib/domain/text/digits';

  let { rule, startDate = null, onpick }: {
    rule: RecurrenceRule | null;
    startDate?: IsoDate | null;
    onpick: (value: RecurrenceRule | null) => void;
  } = $props();
  let type = $state(untrack(() => rule?.type ?? 'NONE'));
  let weekdays = $state(untrack(() => [...(rule?.daysOfWeek ?? [])]));
  let day = $state(untrack(() => rule?.dayOfMonth == null ? '' : toPersianDigits(rule.dayOfMonth)));
  let days = $state(untrack(() => toPersianDigits(rule?.intervalDays ?? 2)));
  let hours = $state(untrack(() => rule?.intervalHours == null ? '' : toPersianDigits(rule.intervalHours)));
  let endDate = $state(untrack(() => rule?.endDate ?? ''));

  const types = [
    ['NONE', 'یک‌بار'], ['DAILY', 'هر روز'], ['WEEKDAYS', 'روزهای کاری'], ['SPECIFIC_DAYS', 'روزهای خاص'],
    ['WEEKLY', 'هر هفته'], ['MONTHLY', 'هر ماه'], ['INTERVAL_DAYS', 'دوره‌ای'],
  ] as const;
  const labels = [[6, 'شنبه'], [7, 'یکشنبه'], [1, 'دوشنبه'], [2, 'سه‌شنبه'], [3, 'چهارشنبه'], [4, 'پنجشنبه'], [5, 'جمعه']] as const;

  function numeric(input: string, max: number): number | null {
    const ascii = toAsciiDigits(input.trim());
    const value = Number(ascii);
    return /^\d+$/.test(ascii) && value >= 1 && value <= max ? value : null;
  }

  const endInvalid = $derived(
    type !== 'NONE' && endDate.trim() !== '' && (
      !isIsoDate(endDate.trim()) || (startDate !== null && endDate.trim() < startDate)
    ),
  );

  const valid = $derived(
    !endInvalid &&
    (type !== 'SPECIFIC_DAYS' || weekdays.length > 0) &&
    (type !== 'MONTHLY' || !day.trim() || numeric(day, 31) !== null) &&
    (type !== 'DAILY' || !hours.trim() || numeric(hours, 24) !== null) &&
    (type !== 'INTERVAL_DAYS' || numeric(days, 365) !== null),
  );

  function save() {
    if (!valid) return;
    if (type === 'NONE') return onpick(null);
    onpick({
      type,
      daysOfWeek: type === 'SPECIFIC_DAYS' ? [...weekdays] : [],
      intervalDays: type === 'INTERVAL_DAYS' ? numeric(days, 365)! : 1,
      intervalHours: type === 'DAILY' ? numeric(hours, 24) : null,
      dayOfMonth: type === 'MONTHLY' ? numeric(day, 31) : null,
      endDate: endDate.trim() ? endDate.trim() : null,
      skippedDates: rule?.skippedDates ?? [],
    });
  }
</script>

<form class="task-picker" onsubmit={(event) => { event.preventDefault(); save(); }}>
  <label>نوع تکرار
    <select bind:value={type}>
      {#each types as [value, label] (value)}<option {value}>{label}</option>{/each}
    </select>
  </label>
  {#if type === 'SPECIFIC_DAYS'}
    <div class="picker-actions" role="group" aria-label="روزهای تکرار">
      {#each labels as [value, label] (value)}
        <button type="button" class="shell-action" aria-pressed={weekdays.includes(value)}
          onclick={() => { weekdays = weekdays.includes(value) ? weekdays.filter((day) => day !== value) : [...weekdays, value]; }}>{label}</button>
      {/each}
    </div>
  {:else if type === 'MONTHLY'}
    <label>روز ماه (۱ تا ۳۱)
      <input inputmode="numeric" bind:value={day} placeholder="روز تاریخ شروع" />
    </label>
  {:else if type === 'INTERVAL_DAYS'}
    <label>هر چند روز (۱ تا ۳۶۵)
      <input inputmode="numeric" bind:value={days} />
    </label>
  {:else if type === 'DAILY'}
    <label>هر چند ساعت (اختیاری)
      <input inputmode="numeric" bind:value={hours} placeholder="۱ تا ۲۴" />
    </label>
    {#if hours.trim()}
      <p class="hint" role="note">هر روز یک بار در برنامه می‌بینی. اعلان ساعتی نداری.</p>
    {/if}
  {/if}
  {#if type !== 'NONE'}
    <label>پایان تکرار (اختیاری)
      <input type="date" dir="ltr" min={startDate ?? undefined} bind:value={endDate} />
    </label>
    {#if endInvalid}
      <p class="invalid" role="alert">تاریخ پایان نباید قبل از تاریخ شروع باشه.</p>
    {/if}
    {#if endDate}
      <button type="button" class="shell-action" onclick={() => { endDate = ''; }}>بدون پایان</button>
    {/if}
  {/if}
  <button class="shell-action confirm" type="submit" disabled={!valid}>تایید</button>
</form>

<style>
  select {
    inline-size: 100%; min-block-size: var(--target-min);
    padding-inline: var(--space-3);
    border-radius: var(--radius-control);
    background: var(--md-surface);
  }
  .hint { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
</style>
