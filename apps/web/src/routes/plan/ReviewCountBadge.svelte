<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { due, total }: { due: number; total: number } = $props();
</script>

<span class="badge tabular-time" aria-live="polite" aria-label={`${toPersianDigits(due)} کارت آماده مرور از ${toPersianDigits(total)}`}>
  {toPersianDigits(due)} / {toPersianDigits(total)}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 10px;
    border-radius: 999px;
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
    font: var(--type-label-m);
    font-weight: 700;
  }
</style>
