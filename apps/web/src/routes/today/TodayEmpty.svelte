<script lang="ts">
  import Icon from '../../lib/ui/Icon.svelte';
  import Pressable from '../../lib/ui/Pressable.svelte';
  let { hasItems, shield, filteredEmpty = false, zeroEssentials = false, onadd, onclearFilter, onshowAll }: {
    hasItems: boolean; shield: boolean; filteredEmpty?: boolean; zeroEssentials?: boolean;
    onadd: (trigger: HTMLElement) => void;
    onclearFilter?: () => void;
    onshowAll?: () => void;
  } = $props();
  const doneState = $derived(hasItems && !filteredEmpty && !zeroEssentials);
</script>

<section class="today-empty" data-tour="empty">
  <span class={['empty-badge', { done: doneState }]} aria-hidden="true">
    <Icon name={doneState ? 'check-circle' : 'event-available'} size={30} />
  </span>
  {#if filteredEmpty}
    <h3>در این گروه وظیفه‌ای نیست</h3>
    <p>فیلتر گروه را بردار تا همه‌ی وظایف این روز را ببینی.</p>
    {#if onclearFilter}
      <button type="button" class="tonal-btn" onclick={onclearFilter}>نمایش همه گروه‌ها</button>
    {/if}
  {:else if zeroEssentials}
    <h3>برای این روز وظیفه ضروری نداری</h3>
    <p>فیلتر «فقط ضروری‌ها» را خاموش کن تا بقیه‌ی وظایف را ببینی.</p>
    {#if onshowAll}
      <button type="button" class="tonal-btn" onclick={onshowAll}>نمایش همه وظایف</button>
    {/if}
  {:else if hasItems && shield}
    <h3>کارهای ضروری امروز کامل شد</h3>
    <p>فیلتر «فقط ضروری‌ها» را خاموش کن تا بقیه‌ی وظایف را ببینی.</p>
    {#if onshowAll}
      <button type="button" class="tonal-btn" onclick={onshowAll}>نمایش همه وظایف</button>
    {/if}
  {:else if hasItems}
    <h3>آفرین! همه‌ی وظایف این روز انجام شد</h3>
    <p>می‌توانی استراحت کنی یا وظیفه جدیدی اضافه کنی.</p>
  {:else}
    <h3>برای این روز وظیفه‌ای برنامه‌ریزی نشده</h3>
    <p>اولین وظیفه را بساز یا از نوار هفته روز دیگری را ببین.</p>
  {/if}
  {#if !filteredEmpty && !zeroEssentials && (!hasItems || !shield)}
    <Pressable onclick={(event) => onadd(event.currentTarget as HTMLElement)}>افزودن وظیفه</Pressable>
  {/if}
</section>

<style>
  .today-empty {
    display: grid;
    justify-items: center;
    text-align: center;
    gap: 8px;
    padding: 36px 24px;
    border: 0;
    border-radius: var(--radius-hero);
    background: var(--md-surface-container-low);
  }
  .empty-badge {
    display: grid;
    place-items: center;
    inline-size: 64px;
    block-size: 64px;
    margin-block-end: 4px;
    border-radius: 50%;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
  }
  .empty-badge.done {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  h3, p { margin: 0; }
  h3 { font: var(--type-title-l); }
  p { font: var(--type-body-m); color: var(--md-on-surface-variant); margin-block-end: 8px; }
  .tonal-btn {
    min-block-size: var(--target-min);
    padding-inline: 20px;
    border: 0;
    border-radius: 999px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--type-label-l);
    cursor: pointer;
  }
</style>
