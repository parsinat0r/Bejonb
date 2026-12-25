<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { due, total }: { due: number; total: number } = $props();
</script>

<span class="badge" aria-label={`${toPersianDigits(due)} کارت آماده مرور از ${toPersianDigits(total)}`}>
  {toPersianDigits(due)} / {toPersianDigits(total)}
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
    font-size: 0.82rem;
    font-weight: 600;
  }
</style>
