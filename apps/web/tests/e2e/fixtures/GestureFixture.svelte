<script lang="ts">
  import Pressable from '../../../src/lib/ui/Pressable.svelte';
  import Sheet from '../../../src/lib/ui/Sheet.svelte';
  import SwipeRow from '../../../src/lib/ui/SwipeRow.svelte';

  let sheetOpen = $state(false);
  let rowOpen = $state(false);
  let trigger: HTMLButtonElement;
  let opens = $state(0);
  let closes = $state(0);
  let holds = $state(0);
  let clicks = $state(0);
  let dismissals = $state(0);
  let pressCount = $state(0);
</script>

<main class="app-shell">
  <button type="button" bind:this={trigger} onclick={() => { sheetOpen = true; }}>باز کردن برگه</button>
  <output data-opens>{opens}</output>
  <output data-closes>{closes}</output>
  <output data-holds>{holds}</output>
  <output data-clicks>{clicks}</output>
  <output data-dismissals>{dismissals}</output>
  <SwipeRow open={rowOpen} onopen={() => { rowOpen = true; opens++; }}
    onclose={() => { rowOpen = false; closes++; }}
    onlongpress={() => { holds++; }}>
    {#snippet actions()}
      <button type="button" onclick={() => { rowOpen = false; closes++; }}>انتقال</button>
    {/snippet}
    <button class="row-title" type="button" onclick={() => { clicks++; }}>وظیفهٔ آزمایشی</button>
  </SwipeRow>
  <Pressable onclick={() => { pressCount++; }}>دکمه آزمایشی</Pressable>
  <output data-press-count>{pressCount}</output>
</main>

<Sheet open={sheetOpen} title="ویرایش وظیفه" returnFocus={trigger}
  onclose={() => { dismissals++; sheetOpen = false; }}>
  <label>عنوان <input /></label>
  <button type="button">ذخیره</button>
</Sheet>

<style>
  .row-title {
    inline-size: 100%;
    block-size: 56px;
  }
</style>
