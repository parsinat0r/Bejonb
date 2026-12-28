<script lang="ts">
  import { onDestroy } from 'svelte';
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
  import Icon from '../../lib/ui/Icon.svelte';

  let { today, onsessionchange }: { today: IsoDate; onsessionchange?: (active: boolean) => void } = $props();

  let editorOpen = $state(false);
  let editing = $state.raw<ErrorCard | null>(null);
  let trigger = $state<HTMLElement | null>(null);
  let sessionQueue = $state.raw<ErrorCard[] | null>(null);

  onDestroy(() => { onsessionchange?.(false); });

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
    onsessionchange?.(true);
  }

  function finishSession() {
    sessionQueue = null;
    onsessionchange?.(false);
  }
</script>

<section class="review-mode" aria-label="جعبه مرور">
  {#if sessionQueue}
    <ReviewSession queue={sessionQueue} {today} onfinish={finishSession} />
  {:else}
    <header class="review-head">
      <div class="title-row" data-tour="review-due">
        <span class="head-icon" aria-hidden="true"><Icon name="review" size={18} /></span>
        <h3>جعبه مرور</h3>
        <ReviewCountBadge due={count.due} total={count.total} />
      </div>
      <div class="head-actions">
        <button type="button" class="pill" data-tour="review-add" onclick={(e) => openNew(e.currentTarget)}>
          <Icon name="plus" size={16} /> افزودن کارت
        </button>
        {#if count.due > 0}
          <button type="button" class="pill primary" data-tour="review-start" onclick={startSession}>
            <Icon name="play" size={16} /> شروع مرور
          </button>
        {/if}
      </div>
    </header>

    {#if reviewTasks.length > 0}
      <section class="review-group" aria-label="وظایف مروری">
        <h4>وظایف مروری</h4>
        <ul class="card-list">
          {#each reviewTasks as task (task.id)}
            <li class="card-row task-review">
              <div class="card-info">
                <strong>{task.title}</strong>
                <div class="offsets">
                  <span class="meta-icon" aria-hidden="true"><Icon name="schedule" size={14} /></span>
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
        <div class="empty">
          <span class="empty-icon" aria-hidden="true"><Icon name="review" size={28} /></span>
          <p>هنوز کارتی در جعبه مرور نداری.</p>
        </div>
      {:else if count.due === 0}
        <div class="empty">
          <span class="empty-icon" aria-hidden="true"><Icon name="check-circle" size={28} /></span>
          <p>امروز کارتی برای مرور نیست.</p>
        </div>
      {:else}
        <ul class="card-list">
          {#each cards as card (card.id)}
            <li class="card-row">
              <div class="card-info">
                <strong>{card.question}</strong>
                <small class="card-meta">
                  <span>{card.subject}</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  <span class="meta-date"><Icon name="schedule" size={13} /> {formatJalali(card.dueDate, 'short')}</span>
                </small>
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
  .review-mode { display: grid; gap: 12px; }
  .review-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .title-row { display: flex; align-items: center; gap: 8px; }
  .head-icon { display: inline-flex; color: var(--md-primary); }
  .title-row h3 { margin: 0; font: var(--type-title-m); }
  .head-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .pill { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-block-size: var(--target-min); padding-inline: 14px; border-radius: 999px; border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: var(--type-label-l); }
  .pill.primary { background: var(--md-primary); color: var(--md-on-primary); border-color: transparent; font-weight: 700; }
  .empty { display: grid; justify-items: center; gap: 8px; padding: 24px 16px; border-radius: var(--radius-card); background: var(--md-surface-container-low); color: var(--md-on-surface-variant); text-align: center; }
  .empty p { margin: 0; font: var(--type-body-m); }
  .empty-icon { inline-size: 56px; block-size: 56px; display: grid; place-items: center; border-radius: 50%; background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .card-list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--radius-join-gap); }
  .card-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; border-radius: var(--radius-join-inner); background: var(--md-surface-container-low); }
  .card-row:first-child { border-start-start-radius: var(--radius-card); border-start-end-radius: var(--radius-card); }
  .card-row:last-child { border-end-start-radius: var(--radius-card); border-end-end-radius: var(--radius-card); }
  .card-info { display: grid; gap: 4px; min-inline-size: 0; }
  .card-info strong { font: var(--type-title-s); overflow-wrap: anywhere; }
  .card-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; color: var(--md-on-surface-variant); font: var(--type-body-s); }
  .meta-date { display: inline-flex; align-items: center; gap: 3px; }
  .meta-icon { display: inline-flex; align-items: center; color: var(--md-on-surface-variant); }
  .row-actions { display: flex; gap: 4px; flex: none; }
  .link { min-block-size: var(--target-min); padding-inline: 8px; border: none; border-radius: var(--radius-chip); background: transparent; color: var(--md-primary); font: var(--type-label-m); }
  .link.danger { color: var(--md-error); }
  .review-group { display: grid; gap: 8px; }
  .review-group h4 { margin: 0; font: var(--type-label-l); color: var(--md-on-surface-variant); }
  .offsets { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-block-start: 4px; }
  .offset { min-block-size: var(--target-min); padding-inline: 10px; border-radius: 999px; border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: var(--type-label-m); }
</style>
