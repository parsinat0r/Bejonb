<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate, MockResult } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import MockResultEditor from './MockResultEditor.svelte';

  let { results, today }: { results: MockResult[]; today: IsoDate } = $props();
  let open = $state(false);
  let trigger = $state<HTMLElement | null>(null);
</script>

<section class="panel" aria-label="نتایج آزمون‌ها">
  <header class="head">
    <h3>نتایج آزمون‌ها</h3>
    <button type="button" class="add" onclick={(e) => { trigger = e.currentTarget; open = true; }}>ثبت نتیجه آزمون</button>
  </header>
  {#if results.length === 0}
    <p class="empty">هنوز نتیجه‌ای ثبت نکرده‌ای.</p>
  {:else}
    <ul class="list">
      {#each results as item (item.id)}
        <li>
          <div>
            <strong>{item.title}</strong>
            <small>{formatJalali(item.localDate, 'short')}{item.source !== 'manual' ? ` · ${item.source}` : ''}</small>
          </div>
          <span class="score">{toPersianDigits(item.scorePercent)}٪</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<MockResultEditor {open} {today} returnFocus={trigger} onclose={() => { open = false; }} />

<style>
  .panel { display: grid; gap: 10px; }
  .head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  h3 { margin: 0; font: var(--type-title-s); }
  .add { min-block-size: 40px; padding-inline: 14px; border: none; border-radius: 999px; background: var(--md-primary-container); color: var(--md-on-primary-container); font: var(--type-label-m); font-weight: 700; }
  .empty { margin: 0; padding: 16px; border-radius: var(--radius-card); background: var(--md-surface-container-low); font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--radius-join-gap); }
  .list li { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px 16px; border-radius: var(--radius-join-inner); background: var(--md-surface-container-low); font: var(--type-body-m); }
  .list li:first-child { border-start-start-radius: var(--radius-card); border-start-end-radius: var(--radius-card); }
  .list li:last-child { border-end-start-radius: var(--radius-card); border-end-end-radius: var(--radius-card); }
  .list li > div { display: grid; gap: 2px; }
  .list small { font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .score { padding: 4px 10px; border-radius: 999px; background: var(--md-secondary-container); color: var(--md-on-secondary-container); font: var(--type-label-l); font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
