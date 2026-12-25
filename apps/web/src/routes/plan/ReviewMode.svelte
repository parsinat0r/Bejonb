<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { dueCards, reviewCount } from '../../lib/domain/engine/review-selectors';
  import type { ErrorCard, IsoDate } from '../../lib/domain/model';
  import { app } from '../../lib/state/app.svelte';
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
  {:else if count.total === 0}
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
</style>
