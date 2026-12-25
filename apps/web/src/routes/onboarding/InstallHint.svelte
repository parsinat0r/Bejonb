<script lang="ts">
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, onclose }: { open: boolean; onclose: () => void } = $props();
</script>

<Sheet {open} title="افزودن به صفحه اصلی" {onclose}>
  <div class="install-hint">
    <p>برای باز کردن سریع‌تر و آفلاین بجنب، می‌تونی اون رو به صفحه اصلی گوشی اضافه کنی:</p>
    <ol>
      <li>در Safari روی دکمه اشتراک (Share) بزن.</li>
      <li>گزینه «Add to Home Screen» یا «افزودن به صفحه اصلی» رو انتخاب کن.</li>
      <li>روی «Add» بزن.</li>
    </ol>
    <button type="button" class="btn" onclick={onclose}>متوجه شدم</button>
  </div>
</Sheet>

<style>
  .install-hint { display: grid; gap: var(--space-3); }
  p, ol { margin: 0; line-height: 1.6; }
  ol { padding-inline-start: 1.25rem; display: grid; gap: 0.25rem; }
  .btn {
    min-block-size: var(--target-min); padding-inline: var(--space-3);
    border: 0; border-radius: var(--radius-control); background: var(--md-primary);
    color: var(--md-on-primary); font: inherit; font-weight: 600; cursor: pointer;
  }
</style>
