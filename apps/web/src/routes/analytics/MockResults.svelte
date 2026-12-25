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
  .panel { display: grid; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  .head { display: flex; justify-content: space-between; align-items: center; gap: var(--space-2); }
  h3 { margin: 0; font-size: 0.95rem; }
  .add { min-block-size: var(--target-min); padding-inline: var(--space-3); border: none; border-radius: 999px; background: var(--md-primary-container); color: var(--md-on-primary-container); font: inherit; font-size: 0.85rem; }
  .empty { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
  .list li { display: flex; justify-content: space-between; align-items: center; gap: var(--space-2); font-size: 0.9rem; }
  .list li > div { display: grid; gap: 0.1rem; }
  .list small { color: var(--md-on-surface-variant); }
  .score { font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
