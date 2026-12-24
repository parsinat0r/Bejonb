<script lang="ts">
  import Icon from './lib/ui/Icon.svelte';
  import Pressable from './lib/ui/Pressable.svelte';

  let clicks = $state(0);
</script>

<Icon name="sprite" />

<main class="app-shell" lang="fa" dir="rtl">
  <header class="brand">
    <img class="brand-mark" src="/icons/logo-128.webp" alt="" width="64" height="64" />
    <div class="brand-copy">
      <h1>بجنب</h1>
      <p>برنامه‌ریزی روزانه، تمرکز و مرور</p>
    </div>
  </header>

  <div class="steps" role="img" aria-label="نقش گام‌های حرکت"></div>

  <p class="todo-preview">
    <Icon name="today" label="امروز" />
    <span>هر روز یک قدم تازه</span>
  </p>

  <div class="press-demo">
    <Pressable onclick={() => (clicks += 1)}>دکمه آزمایشی</Pressable>
    <p class="press-count" aria-live="polite">تعداد فشار: <span data-press-count>{clicks}</span></p>
  </div>
</main>
