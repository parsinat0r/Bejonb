<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { count, ondismiss, onopen }: {
    count: number;
    ondismiss: () => void;
    onopen: () => void;
  } = $props();
</script>

<aside class="reminder-banner" role="status" aria-live="polite">
  <p class="msg">{toPersianDigits(count)} وظیفه امروز باقی مونده.</p>
  <div class="actions">
    <button type="button" class="btn" onclick={onopen}>برو به برنامه</button>
    <button type="button" class="btn ghost" onclick={ondismiss}>امروز دیگه نشون نده</button>
  </div>
</aside>

<style>
  .reminder-banner {
    display: grid; gap: var(--space-2); padding: var(--space-3);
    border-radius: var(--radius-card);
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  .msg { margin: 0; font-weight: 600; font-size: 0.92rem; }
  .actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .btn {
    min-block-size: var(--target-min); padding-inline: var(--space-3);
    border: 0; border-radius: var(--radius-control); font: inherit; font-weight: 500; cursor: pointer;
    background: var(--md-surface); color: var(--md-on-surface);
  }
  .btn.ghost { background: transparent; color: inherit; text-decoration: underline; }
</style>
