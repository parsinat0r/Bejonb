<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { BurnupPoint } from '../../lib/domain/engine/universal-plan';
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { points }: { points: BurnupPoint[] } = $props();
  const total = $derived(points.at(-1)?.plannedMinutes ?? 0);
  const done = $derived(points.at(-1)?.completedMinutes ?? 0);
  const maxVal = $derived(Math.max(1, ...points.flatMap((p) => [p.plannedMinutes, p.completedMinutes])));
  const xFor = (i: number) => (points.length <= 1 ? 50 : (i / (points.length - 1)) * 100);
  const yFor = (v: number) => 100 - (v / maxVal) * 90 - 5;
  const plannedLine = $derived(points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.plannedMinutes).toFixed(1)}`).join(' '));
  const doneLine = $derived(points.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.completedMinutes).toFixed(1)}`).join(' '));
  const doneArea = $derived(
    points.length > 1
      ? `0,95 ${doneLine} 100,95`
      : '',
  );
</script>

<section aria-label="نمودار پیشرفت">
  <h3>پیشرفت تجمعی</h3>
  {#if total > 0}
    <p class="summary">انجام‌شده: {toPersianDigits(done)} از {toPersianDigits(total)} دقیقه</p>
    {#if points.length > 1}
      <div class="axis-meta tabular-time">
        <span>{formatJalali(points[0]!.date, 'short')}</span>
        <span>سقف: {toPersianDigits(maxVal)} دقیقه</span>
        <span>{formatJalali(points.at(-1)!.date, 'short')}</span>
      </div>
      <svg class="burnup-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="burnup-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--md-primary)" stop-opacity="0.28" />
            <stop offset="100%" stop-color="var(--md-primary)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <polygon points={doneArea} fill="url(#burnup-fill)" />
        <polyline points={plannedLine} fill="none" stroke="var(--md-outline-variant)" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke" />
        <polyline points={doneLine} fill="none" stroke="var(--md-primary)" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke" />
      </svg>
    {/if}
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
  section { padding: 18px; background: var(--md-surface-container-low); border-radius: var(--radius-hero); min-inline-size: 0; display: grid; gap: 8px; }
  h3, p { margin: 0; }
  h3 { font: var(--type-title-m); font-weight: 700; }
  p { color: var(--md-on-surface-variant); font: var(--type-body-m); }
  .summary { margin-block: 0; }
  .axis-meta { display: flex; justify-content: space-between; font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .burnup-svg { inline-size: 100%; block-size: 130px; display: block; margin-block: 4px; }
  summary { min-block-size: var(--target-min); align-content: center; font: var(--type-label-l); cursor: pointer; }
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
