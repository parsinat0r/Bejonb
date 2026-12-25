<script lang="ts">
  import Pressable from '../../lib/ui/Pressable.svelte';
  let { hasItems, shield, filteredEmpty = false, zeroEssentials = false, onadd, onclearFilter, onshowAll }: {
    hasItems: boolean; shield: boolean; filteredEmpty?: boolean; zeroEssentials?: boolean;
    onadd: (trigger: HTMLElement) => void;
    onclearFilter?: () => void;
    onshowAll?: () => void;
  } = $props();
</script>

<section class="today-empty">
  {#if filteredEmpty}
    <h3>در این گروه وظیفه‌ای نیست</h3>
    <p>فیلتر گروه را بردار تا همه‌ی وظایف این روز را ببینی.</p>
    {#if onclearFilter}
      <button type="button" class="shell-action" onclick={onclearFilter}>نمایش همه گروه‌ها</button>
    {/if}
  {:else if zeroEssentials}
    <h3>برای این روز وظیفه ضروری نداری</h3>
    <p>فیلتر «فقط ضروری‌ها» را خاموش کن تا بقیه‌ی وظایف را ببینی.</p>
    {#if onshowAll}
      <button type="button" class="shell-action" onclick={onshowAll}>نمایش همه وظایف</button>
    {/if}
  {:else if hasItems && shield}
    <h3>کارهای ضروری امروز کامل شد</h3>
    <p>فیلتر «فقط ضروری‌ها» را خاموش کن تا بقیه‌ی وظایف را ببینی.</p>
    {#if onshowAll}
      <button type="button" class="shell-action" onclick={onshowAll}>نمایش همه وظایف</button>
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
    justify-items: start;
    gap: var(--space-2);
    padding: var(--space-4);
    border: 1px solid var(--md-outline-variant);
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  h3, p { margin: 0; }
  h3 { font-size: 1rem; }
  p { color: var(--md-on-surface-variant); }
</style>
