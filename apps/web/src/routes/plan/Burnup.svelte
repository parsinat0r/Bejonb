<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { BurnupPoint } from '../../lib/domain/engine/universal-plan';
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { points }: { points: BurnupPoint[] } = $props();
  const total = $derived(points.at(-1)?.plannedMinutes ?? 0);
  const done = $derived(points.at(-1)?.completedMinutes ?? 0);
</script>

<section aria-label="نمودار پیشرفت">
  <h3>پیشرفت تجمعی</h3>
  {#if total > 0}
    <p class="summary">انجام‌شده: {toPersianDigits(done)} از {toPersianDigits(total)} دقیقه</p>
    <details>
      <summary>جزئیات پیشرفت</summary>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to scroll the data.) -->
      <div class="chart" role="region" aria-label="داده‌های نمودار پیشرفت" tabindex="0">
        <table aria-label="پیشرفت تجمعی">
          <thead><tr><th scope="col">تاریخ</th><th scope="col">برنامه (دقیقه)</th><th scope="col">انجام‌شده</th></tr></thead>
          <tbody>
            {#each points as point (point.date)}
              <tr>
                <th scope="row">{formatJalali(point.date, 'short')}</th>
                <td><span>{toPersianDigits(point.plannedMinutes)}</span><meter aria-hidden="true" class="planned" max={total} value={point.plannedMinutes}></meter></td>
                <td><span>{toPersianDigits(point.completedMinutes)}</span><meter aria-hidden="true" max={total} value={point.completedMinutes}></meter></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>
  {:else}
    <p>هنوز داده‌ای برای نمودار نیست</p>
  {/if}
</section>

<style>
  section { padding: var(--space-3); background: var(--md-surface-container-low); border-radius: var(--radius-control); min-inline-size: 0; }
  h3, p { margin: 0; }
  p { color: var(--md-on-surface-variant); }
  .summary { margin-block: var(--space-1); }
  summary { min-block-size: var(--target-min); align-content: center; font-weight: 600; cursor: pointer; }
  .chart { max-block-size: 12rem; overflow: auto; }
  table { table-layout: fixed; inline-size: 100%; border-collapse: collapse; }
  th, td { padding: var(--space-1); text-align: start; overflow-wrap: anywhere; }
  thead { position: sticky; inset-block-start: 0; background: var(--md-surface-container-low); }
  meter {
    appearance: none; display: block; inline-size: 100%; block-size: 0.35rem;
    --bar-color: var(--md-primary);
  }
  .planned { --bar-color: var(--md-tertiary); }
  meter::-webkit-meter-bar { background: var(--md-surface-container-high); border: 0; border-radius: var(--radius-control); }
  meter::-webkit-meter-optimum-value { background: var(--bar-color); }
  meter::-moz-meter-bar { background: var(--bar-color); }
</style>
