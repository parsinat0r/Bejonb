<script lang="ts">
  import { reviewCard } from '../../lib/domain/engine/sm2';
  import type { ErrorCard, IsoDate, ReviewRating } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { app } from '../../lib/state/app.svelte';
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
  let reviewed = $state(0);
  let error = $state('');
  let gradingId = $state<string | null>(null);

  const current = $derived(queue[index] ?? null);
  const remaining = $derived(Math.max(0, queue.length - index));

  async function grade(rating: ReviewRating) {
    const repo = app.repository;
    if (!repo || !current || gradingId === current.id) return;
    const cardId = current.id;
    gradingId = cardId;
    error = '';
    try {
      await repo.reviewErrorCard(cardId, rating, today);
      reviewed++;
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
      <span>{current.subject}</span>
      <span>باقی‌مانده: {toPersianDigits(remaining)}</span>
    </div>

    <div class="card">
      <p class="question">{current.question}</p>
      <ReviewPhoto name={current.attachmentName} alt={current.question} />
      {#if flipped}
        <hr />
        <p class="answer">{current.note || 'پاسخی ثبت نشده.'}</p>
      {/if}
    </div>

    {#if error}<p class="err" role="alert">{error}</p>{/if}

    {#if !flipped}
      <button type="button" class="flip" onclick={() => { flipped = true; }}>
        نمایش پاسخ
      </button>
    {:else}
      <div class="grades" role="group" aria-label="ارزیابی مرور">
        {#each ratings as item (item.rating)}
          <button
            type="button"
            class="grade"
            disabled={gradingId === current.id}
            onclick={() => void grade(item.rating)}
          >
            <strong>{item.label}</strong>
            <small>{intervalLabel(current, item.rating)}</small>
          </button>
        {/each}
      </div>
    {/if}

    <button type="button" class="exit" onclick={onfinish}>بستن جلسه</button>
  {:else}
    <div class="summary">
      <p>مرور شده: {toPersianDigits(reviewed)}</p>
      <p>باقی‌مانده: {toPersianDigits(remaining)}</p>
      <button type="button" class="flip" onclick={onfinish}>پایان جلسه</button>
    </div>
  {/if}
</section>

<style>
  .session { display: grid; gap: var(--space-3); }
  .meta { display: flex; justify-content: space-between; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .card { padding: var(--space-4); border-radius: var(--radius-card); background: var(--md-surface-container-high); display: grid; gap: var(--space-3); }
  .question, .answer { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
  .answer { color: var(--md-on-surface-variant); }
  hr { border: none; border-block-start: 1px solid var(--md-outline-variant); margin: 0; }
  .grades { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
  .grade { display: grid; gap: 0.1rem; min-block-size: var(--target-min); padding: var(--space-2); border-radius: var(--radius-control); border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: inherit; }
  .flip { min-block-size: var(--target-min); border: none; border-radius: 999px; background: var(--md-primary); color: var(--md-on-primary); font: inherit; font-weight: 700; }
  .exit { min-block-size: var(--target-min); border: 1px solid var(--md-outline-variant); border-radius: 999px; background: transparent; color: var(--md-on-surface); font: inherit; }
  .summary { display: grid; gap: var(--space-2); text-align: center; padding: var(--space-4); border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  .summary p { margin: 0; }
  .err { margin: 0; color: var(--md-error); font-size: 0.85rem; }
</style>
