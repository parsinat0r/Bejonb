<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { dueCards, reviewCount } from '../../lib/domain/engine/review-selectors';
  import type { ErrorCard, IsoDate } from '../../lib/domain/model';
  import { REVIEW_OFFSETS, scheduleReviewFollowUp, toggleReviewFlag } from '../../lib/domain/engine/task-actions';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { app } from '../../lib/state/app.svelte';
  import { pushUndo } from '../../lib/state/undo.svelte';
  import ReviewCardEditor from './ReviewCardEditor.svelte';
  import ReviewCountBadge from './ReviewCountBadge.svelte';
  import ReviewSession from './ReviewSession.svelte';

  let { today }: { today: IsoDate } = $props();

  let editorOpen = $state(false);
  let editing = $state.raw<ErrorCard | null>(null);
  let trigger = $state<HTMLElement | null>(null);
  let sessionQueue = $state.raw<ErrorCard[] | null>(null);

  const cards = $derived(app.errorCards);
  const count = $derived(reviewCount(cards, today));
  const due = $derived(dueCards(cards, today));
  const reviewTasks = $derived(app.items.filter((item) => item.isReviewItem && !item.isArchived && item.deletedAt === null));
  let schedulingId = $state<string | null>(null);

  async function scheduleTask(itemId: string, offsetDays: number) {
    const repo = app.repository;
    if (!repo || schedulingId === itemId) return;
    schedulingId = itemId;
    try {
      const { undo } = await scheduleReviewFollowUp(repo, itemId, today, offsetDays, Date.now());
      pushUndo('وظیفه مرور زمان‌بندی شد', undo);
    } finally {
      if (schedulingId === itemId) schedulingId = null;
    }
  }

  async function unpinTask(itemId: string) {
    const repo = app.repository;
    if (!repo) return;
    const undo = await toggleReviewFlag(repo, itemId, false, Date.now());
    pushUndo('از وظایف مروری برداشته شد', undo);
  }

  function openNew(el: HTMLElement) {
    editing = null;
    trigger = el;
    editorOpen = true;
  }

  function openEdit(card: ErrorCard, el: HTMLElement) {
    editing = card;
    trigger = el;
    editorOpen = true;
  }

  async function softDelete(card: ErrorCard) {
    const repo = app.repository;
    if (!repo) return;
    await repo.saveErrorCard({ ...card, deletedAt: Date.now() });
  }

  function startSession() {
    if (!due.length) return;
    // Freeze ordered due queue at session start so mid-session changes do not shift indices.
    sessionQueue = [...due];
  }
</script>

<section class="review-mode" aria-label="جعبه مرور">
  <header class="review-head">
    <div class="title-row">
      <h3>جعبه مرور</h3>
      <ReviewCountBadge due={count.due} total={count.total} />
    </div>
    <div class="head-actions">
      <button type="button" class="pill" onclick={(e) => openNew(e.currentTarget)}>افزودن کارت</button>
      {#if !sessionQueue && count.due > 0}
        <button type="button" class="pill primary" onclick={startSession}>شروع مرور</button>
      {/if}
    </div>
  </header>

  {#if sessionQueue}
    <ReviewSession queue={sessionQueue} {today} onfinish={() => { sessionQueue = null; }} />
  {:else}
    {#if reviewTasks.length > 0}
      <section class="review-group" aria-label="وظایف مروری">
        <h4>وظایف مروری</h4>
        <ul class="card-list">
          {#each reviewTasks as task (task.id)}
            <li class="card-row task-review">
              <div class="card-info">
                <strong>{task.title}</strong>
                <div class="offsets">
                  {#each REVIEW_OFFSETS as days (days)}
                    <button type="button" class="offset" disabled={schedulingId === task.id} onclick={() => void scheduleTask(task.id, days)}>
                      +{toPersianDigits(days)} روز
                    </button>
                  {/each}
                  <button type="button" class="link danger" onclick={() => void unpinTask(task.id)}>برداشتن</button>
                </div>
              </div>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <section class="review-group" aria-label="کارت‌های مرور">
      <h4>کارت‌های مرور</h4>
      {#if count.total === 0}
        <p class="empty">هنوز کارتی در جعبه مرور نداری.</p>
      {:else if count.due === 0}
        <p class="empty">امروز کارتی برای مرور نیست.</p>
      {:else}
        <ul class="card-list">
          {#each cards as card (card.id)}
            <li class="card-row">
              <div class="card-info">
                <strong>{card.question}</strong>
                <small>{card.subject} · {formatJalali(card.dueDate, 'short')}</small>
              </div>
              <div class="row-actions">
                <button type="button" class="link" onclick={(e) => openEdit(card, e.currentTarget)}>ویرایش</button>
                <button type="button" class="link danger" onclick={() => void softDelete(card)}>حذف</button>
              </div>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}
</section>

<ReviewCardEditor open={editorOpen} card={editing} {today} returnFocus={trigger} onsaved={() => {}} onclose={() => { editorOpen = false; }} />

<style>
  .review-mode { display: grid; gap: var(--space-3); }
  .review-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .title-row { display: flex; align-items: center; gap: var(--space-2); }
  .title-row h3 { margin: 0; font-size: 1rem; }
  .head-actions { display: flex; gap: var(--space-2); }
  .pill { min-block-size: var(--target-min); padding-inline: var(--space-3); border-radius: 999px; border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: inherit; font-size: 0.88rem; }
  .pill.primary { background: var(--md-primary); color: var(--md-on-primary); border-color: transparent; font-weight: 600; }
  .empty { margin: 0; padding: var(--space-4); border-radius: var(--radius-card); background: var(--md-surface-container-low); color: var(--md-on-surface-variant); text-align: center; }
  .card-list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
  .card-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-control); background: var(--md-surface-container-low); }
  .card-info { display: grid; gap: 0.15rem; min-inline-size: 0; }
  .card-info strong { overflow-wrap: anywhere; }
  .card-info small { color: var(--md-on-surface-variant); }
  .row-actions { display: flex; gap: var(--space-2); flex: none; }
  .link { min-block-size: var(--target-min); border: none; background: transparent; color: var(--md-primary); font: inherit; font-size: 0.85rem; }
  .link.danger { color: var(--md-error); }
  .review-group { display: grid; gap: var(--space-2); }
  .review-group h4 { margin: 0; font-size: 0.9rem; color: var(--md-on-surface-variant); }
  .offsets { display: flex; flex-wrap: wrap; gap: var(--space-1); margin-block-start: var(--space-1); }
  .offset { min-block-size: 2rem; padding-inline: var(--space-2); border-radius: 999px; border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: inherit; font-size: 0.78rem; }
</style>
