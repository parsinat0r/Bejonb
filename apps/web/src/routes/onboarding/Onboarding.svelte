<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, oncreate, ondemo, onskip }: {
    open: boolean;
    oncreate: () => void;
    ondemo: () => void;
    onskip: () => void;
  } = $props();

  let step = $state(1);
</script>

<Sheet {open} title="خوش اومدی به بجنب" onclose={onskip}>
  <div class="onboarding">
    <div class="top">
      <span class="step">مرحله {toPersianDigits(step)} از ۴</span>
      <button type="button" class="ghost" onclick={onskip}>رد کردن</button>
    </div>

    {#if step === 1}
      <p>بجنب برنامه روزانه، تمرکز و مرور تو رو همین‌جا روی دستگاه نگه می‌داره. بدون حساب کاربری و کاملاً آفلاین.</p>
    {:else if step === 2}
      <p>می‌تونی تم روشن، تیره، پالت رنگی و کاهش حرکت رو هر وقت خواستی از تنظیمات عوض کنی.</p>
    {:else if step === 3}
      <p>جعبه مرور و یادآورهای داخل برنامه اختیاری هستن و فقط وقتی خودت بخوای فعال می‌شن.</p>
    {:else}
      <p>آماده‌ای شروع کنیم؟ یکی از راه‌های زیر رو انتخاب کن:</p>
      <div class="choices">
        <button type="button" class="btn primary" onclick={oncreate}>ساخت اولین وظیفه</button>
        <button type="button" class="btn" onclick={ondemo}>امتحان حالت دمو (نمونه کامل)</button>
        <button type="button" class="btn ghost" onclick={onskip}>ورود با فضای خالی</button>
      </div>
    {/if}

    {#if step < 4}
      <div class="nav">
        {#if step > 1}
          <button type="button" class="btn" onclick={() => { step -= 1; }}>قبلی</button>
        {/if}
        <button type="button" class="btn primary" onclick={() => { step += 1; }}>بعدی</button>
      </div>
    {/if}
  </div>
</Sheet>

<style>
  .onboarding { display: grid; gap: var(--space-3); }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .step { font-size: 0.85rem; color: var(--md-on-surface-variant); }
  p { margin: 0; line-height: 1.65; }
  .choices, .nav { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .btn, .ghost {
    min-block-size: var(--target-min); padding-inline: var(--space-3);
    border: 0; border-radius: var(--radius-control); font: inherit; font-weight: 600; cursor: pointer;
    background: var(--md-surface-container-high); color: inherit;
  }
  .btn.primary { background: var(--md-primary); color: var(--md-on-primary); }
  .ghost { background: transparent; color: var(--md-primary); }
</style>
