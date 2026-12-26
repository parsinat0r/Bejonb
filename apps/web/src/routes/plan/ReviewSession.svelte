<script lang="ts">
  import { onDestroy } from 'svelte';
  import { reviewCard } from '../../lib/domain/engine/sm2';
  import type { ErrorCard, IsoDate, ReviewRating } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { app } from '../../lib/state/app.svelte';
  import { reducedMotion } from '../../lib/motion/motion-tokens';
  import Icon from '../../lib/ui/Icon.svelte';
  import ReviewPhoto from '../../lib/ui/ReviewPhoto.svelte';

  let { queue, today, onfinish }: {
    queue: ErrorCard[];
    today: IsoDate;
    onfinish: () => void;
  } = $props();

  const ratings: Array<{ rating: ReviewRating; label: string }> = [
    { rating: 'AGAIN', label: 'دوباره' },
    { rating: 'HARD', label: 'سخت' },
    { rating: 'GOOD', label: 'خوب' },
    { rating: 'EASY', label: 'آسان' },
  ];

  let index = $state(0);
  let flipped = $state(false);
  let flipPhase = $state<'idle' | 'out' | 'in'>('idle');
  let reviewed = $state(0);
  let error = $state('');
  let gradingId = $state<string | null>(null);
  let flipTimer: ReturnType<typeof setTimeout> | undefined;
  let flipFrame: number | undefined;

  const current = $derived(queue[index] ?? null);
  const remaining = $derived(Math.max(0, queue.length - index));
  const progress = $derived(queue.length > 0 ? Math.min(1, index / queue.length) : 0);

  function clearFlip() {
    clearTimeout(flipTimer);
    flipTimer = undefined;
    if (flipFrame !== undefined) {
      cancelAnimationFrame(flipFrame);
      flipFrame = undefined;
    }
    flipPhase = 'idle';
  }

  $effect(() => {
    void current?.id;
    clearFlip();
    flipped = false;
  });

  onDestroy(clearFlip);

  function reveal() {
    if (flipped || flipPhase !== 'idle') return;
    if (reducedMotion()) {
      flipped = true;
      return;
    }
    flipPhase = 'out';
    flipTimer = setTimeout(() => {
      flipped = true;
      flipPhase = 'in';
      flipFrame = requestAnimationFrame(() => {
        flipFrame = undefined;
        flipPhase = 'idle';
      });
    }, 150);
  }

  async function grade(rating: ReviewRating) {
    const repo = app.repository;
    if (!repo || !current || gradingId === current.id) return;
    const cardId = current.id;
    gradingId = cardId;
    error = '';
    try {
      const updated = await repo.reviewErrorCard(cardId, rating, today);
      if (updated === null) {
        error = 'این کارت دیگر در دسترس نیست.';
      }
      reviewed++;
      clearFlip();
      flipped = false;
      index++;
    } catch {
      error = 'ثبت ارزیابی انجام نشد. دوباره تلاش کن.';
    } finally {
      if (gradingId === cardId) gradingId = null;
    }
  }

  function intervalLabel(card: ErrorCard, rating: ReviewRating): string {
    const days = reviewCard(card, rating, today, 0).intervalDays;
    return `${toPersianDigits(days)} روز`;
  }
</script>

<section class="session" aria-label="جلسه مرور">
  {#if current}
    <div class="meta">
      <span class="subject-chip">{current.subject}</span>
      <span class="remaining tabular-time" aria-live="polite">باقی‌مانده: {toPersianDigits(remaining)}</span>
    </div>

    <div class="progress-track" aria-hidden="true">
      <span class="progress-fill" style={`transform: scaleX(${progress})`}></span>
    </div>

    {#key current.id}
      <div class="card-stage">
        <div class={`card-face flip-${flipPhase}`}>
          {#if !flipped}
            <p class="question">{current.question}</p>
            <ReviewPhoto name={current.attachmentName} alt={current.question} />
          {:else}
            <p class="question back-q">{current.question}</p>
            <hr />
            <p class="answer" data-selectable>{current.note || 'پاسخی ثبت نشده.'}</p>
            <ReviewPhoto name={current.attachmentName} alt={current.question} />
          {/if}
        </div>
      </div>
    {/key}

    {#if error}<p class="err" role="alert">{error}</p>{/if}

    {#if !flipped}
      <button type="button" class="flip" disabled={flipPhase !== 'idle'} onclick={reveal}>
        <Icon name="flip" size={18} />
        نمایش پاسخ
      </button>
    {:else}
      <p class="grade-prompt">یادآوری چطور بود؟</p>
      <div class="grades" role="group" aria-label="ارزیابی مرور">
        {#each ratings as item (item.rating)}
          <button
            type="button"
            class="grade"
            disabled={gradingId === current.id}
            onclick={() => void grade(item.rating)}
          >
            <strong>{item.label}</strong>
            <small class="tabular-time">{intervalLabel(current, item.rating)}</small>
          </button>
        {/each}
      </div>
    {/if}

    <button type="button" class="exit" onclick={onfinish}>بستن جلسه</button>
  {:else}
    <div class="summary">
      <span class="summary-icon" aria-hidden="true"><Icon name="check-circle" size={28} /></span>
      <p class="tabular-time">مرور شده: {toPersianDigits(reviewed)}</p>
      <p class="tabular-time">باقی‌مانده: {toPersianDigits(remaining)}</p>
      <button type="button" class="flip" onclick={onfinish}>پایان جلسه</button>
    </div>
  {/if}
</section>

<style>
  .session { container-type: inline-size; display: grid; gap: 12px; }
  .meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .subject-chip { padding: 4px 10px; border-radius: 999px; background: var(--md-secondary-container); color: var(--md-on-secondary-container); font: var(--type-label-m); font-weight: 600; }
  .remaining { font: var(--type-label-m); color: var(--md-on-surface-variant); }
  .progress-track { inline-size: 100%; block-size: 4px; border-radius: 999px; background: var(--md-surface-container-highest); overflow: hidden; }
  .progress-fill { display: block; inline-size: 100%; block-size: 100%; border-radius: inherit; background: var(--md-primary); transform-origin: right center; transition: transform 240ms cubic-bezier(0.2, 0.9, 0.3, 1); }

  .card-stage { perspective: 960px; animation: card-enter 280ms cubic-bezier(0.2, 0.9, 0.3, 1); }
  .card-face {
    padding: 20px;
    min-block-size: 168px;
    border-radius: var(--radius-hero);
    background: var(--md-surface-container-high);
    display: grid;
    align-content: start;
    gap: 12px;
    transform-origin: center center;
    transform: rotateY(0deg);
    transition: transform 150ms cubic-bezier(0.2, 0.9, 0.3, 1);
  }
  .card-face.flip-out { transform: rotateY(90deg); transition-timing-function: ease-in; }
  .card-face.flip-in { transform: rotateY(-90deg); transition: none; }
  .question { margin: 0; font: var(--type-headline-s); color: var(--md-on-surface); overflow-wrap: anywhere; }
  .back-q { font: var(--type-label-l); color: var(--md-on-surface-variant); }
  .answer { margin: 0; font: var(--type-body-l); color: var(--md-on-surface); overflow-wrap: anywhere; }
  hr { border: none; border-block-start: 1px solid var(--md-outline-variant); margin: 0; }

  .grade-prompt { margin: 0; font: var(--type-label-l); color: var(--md-on-surface-variant); text-align: center; }
  .grades { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .grade {
    display: grid;
    place-items: center;
    gap: 2px;
    min-block-size: var(--target-min);
    padding: 8px 6px;
    border-radius: var(--radius-control);
    border: 1px solid var(--md-outline-variant);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
    scroll-margin-block-end: var(--bottom-stack-space, 112px);
  }
  .grade strong { font-weight: 700; }
  .grade small { font: var(--type-label-s); color: var(--md-on-surface-variant); }
  @container (max-width: 340px) {
    .grades { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  .flip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-block-size: var(--target-min);
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: var(--type-label-l);
    font-weight: 700;
    scroll-margin-block-end: var(--bottom-stack-space, 112px);
  }
  .exit {
    min-block-size: 48px;
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
  }
  .summary { display: grid; justify-items: center; gap: 10px; text-align: center; padding: 24px 16px; border-radius: var(--radius-hero); background: var(--md-surface-container-low); }
  .summary p { margin: 0; font: var(--type-title-s); }
  .summary-icon { inline-size: 56px; block-size: 56px; display: grid; place-items: center; border-radius: 50%; background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .err { margin: 0; color: var(--md-error); font: var(--type-body-s); }

  @keyframes card-enter {
    from { opacity: 0; transform: translateX(-33%); }
    to { opacity: 1; transform: translateX(0); }
  }
  :global([data-calm-motion='true']) .card-stage { animation: none; }
  :global([data-calm-motion='true']) .card-face { transition: none; }
  :global([data-calm-motion='true']) .progress-fill { transition: none; }
</style>
