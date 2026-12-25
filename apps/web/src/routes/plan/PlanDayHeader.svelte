<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { DaySnapshot } from '../../lib/domain/engine/universal-plan';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';

  let { snapshot, onadd, oncap }: {
    snapshot: DaySnapshot; onadd: (trigger: HTMLElement) => void; oncap: (trigger: HTMLElement) => void;
  } = $props();
  const day = $derived(formatJalali(snapshot.date, 'long'));
</script>

<header>
  <div class="summary">
    <h3>{day}</h3>
    <p>کل روز: {toPersianDigits(snapshot.completedMinutes)} از {toPersianDigits(snapshot.plannedMinutes)} دقیقه انجام شده</p>
  </div>
  <div class="actions">
    <button class="shell-action" type="button" aria-label="ویرایش ظرفیت روز" onclick={(event) => oncap(event.currentTarget)}>
      {toPersianDigits(snapshot.capMinutes)} دقیقه ظرفیت
    </button>
    <button class="shell-action" type="button" aria-label="افزودن وظیفه به این روز" onclick={(event) => onadd(event.currentTarget)}>
      <Icon name="plus" size={20} />
    </button>
  </div>
</header>

<style>
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .summary { min-inline-size: 0; }
  h3, p { margin: 0; overflow-wrap: anywhere; }
  p { color: var(--md-on-surface-variant); }
  .actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
</style>
