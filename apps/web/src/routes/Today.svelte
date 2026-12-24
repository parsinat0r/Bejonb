<script lang="ts">
  import Icon from '../lib/ui/Icon.svelte';
  import Pressable from '../lib/ui/Pressable.svelte';

  let clicks = $state(0);
</script>

<div class="today-preview">
  <h2 class="route-heading">امروز</h2>
  <div class="steps" role="img" aria-label="نقش گام‌های حرکت"></div>
  <p class="todo-preview">
    <Icon name="today" label="امروز" />
    <span>هر روز یک قدم تازه</span>
  </p>
  <div class="press-demo">
    <Pressable onclick={() => (clicks += 1)}>دکمه آزمایشی</Pressable>
    <p class="press-count" aria-live="polite">تعداد فشار: <span data-press-count>{clicks}</span></p>
  </div>
</div>

<style>
  .today-preview {
    display: grid;
    gap: var(--space-6);
  }
</style>
