<script lang="ts">
  import { untrack } from 'svelte';
  import { newId, type ErrorCard, type IsoDate } from '../../lib/domain/model';
  import { deleteAttachment } from '../../lib/services/attachments';
  import { app } from '../../lib/state/app.svelte';
  import PhotoField from '../../lib/ui/PhotoField.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, card, today, returnFocus, onsaved, onclose }: {
    open: boolean;
    card: ErrorCard | null;
    today: IsoDate;
    returnFocus: HTMLElement | null;
    onsaved: () => void;
    onclose: () => void;
  } = $props();

  let question = $state('');
  let note = $state('');
  let subjectId = $state('');
  let attachmentName = $state<string | null>(null);
  let pendingNewAttachment = $state<string | null>(null);
  let error = $state('');
  let saving = $state(false);
  const subjects = $derived(app.subjects.filter((s) => !s.isArchived));

  $effect(() => {
    if (!open) return;
    untrack(() => {
      question = card?.question ?? '';
      note = card?.note ?? '';
      subjectId = card?.subjectId ?? '';
      attachmentName = card?.attachmentName ?? null;
      pendingNewAttachment = null;
      error = '';
    });
  });

  function handleClose() {
    if (pendingNewAttachment && pendingNewAttachment !== card?.attachmentName) {
      void deleteAttachment(pendingNewAttachment).catch(() => {});
    }
    pendingNewAttachment = null;
    onclose();
  }

  function pickPhoto(name: string) {
    if (pendingNewAttachment && pendingNewAttachment !== card?.attachmentName) {
      void deleteAttachment(pendingNewAttachment).catch(() => {});
    }
    pendingNewAttachment = name;
    attachmentName = name;
  }

  function removePhoto() {
    if (pendingNewAttachment && pendingNewAttachment !== card?.attachmentName) {
      void deleteAttachment(pendingNewAttachment).catch(() => {});
    }
    pendingNewAttachment = null;
    attachmentName = null;
  }

  async function save() {
    const repo = app.repository;
    if (!repo || saving) return;
    if (!question.trim()) { error = 'متن سوال را بنویس.'; return; }
    saving = true;
    error = '';
    try {
      const subjectName = subjects.find((s) => s.id === subjectId)?.name ?? card?.subject ?? 'عمومی';
      const next: ErrorCard = card
        ? { ...card, question: question.trim(), note: note.trim(), subjectId: subjectId || null, subject: subjectName, attachmentName }
        : {
            id: newId('rev'),
            subject: subjectName,
            question: question.trim(),
            note: note.trim(),
            attachmentName,
            easeFactor: 2.5,
            intervalDays: 0,
            reps: 0,
            dueDate: today,
            updatedAt: Date.now(),
            deletedAt: null,
            subjectId: subjectId || null,
          };
      await repo.saveErrorCard(next);
      pendingNewAttachment = null;
      onsaved();
      onclose();
    } catch {
      if (pendingNewAttachment && pendingNewAttachment !== card?.attachmentName) {
        void deleteAttachment(pendingNewAttachment).catch(() => {});
        pendingNewAttachment = null;
        attachmentName = card?.attachmentName ?? null;
      }
      error = 'ذخیره کارت انجام نشد. دوباره تلاش کن.';
    } finally {
      saving = false;
    }
  }
</script>

<Sheet {open} title={card ? 'ویرایش کارت' : 'کارت جدید'} {returnFocus} onclose={handleClose}>
  <form class="editor" onsubmit={(event) => { event.preventDefault(); void save(); }}>
    <label>سوال
      <textarea bind:value={question} rows="3" placeholder="سوال یا نکته کلیدی…"></textarea>
    </label>
    <label>پاسخ یا نکته
      <textarea bind:value={note} rows="3" placeholder="پاسخ درست…"></textarea>
    </label>
    <label>گروه
      <select bind:value={subjectId}>
        <option value="">عمومی</option>
        {#each subjects as subject (subject.id)}
          <option value={subject.id}>{subject.name}</option>
        {/each}
      </select>
    </label>
    <PhotoField name={attachmentName} alt={question.trim() || 'عکس کارت مرور'} onpick={pickPhoto} onremove={removePhoto} />
    {#if error}<p class="err" role="alert">{error}</p>{/if}
    <button type="submit" class="save" disabled={saving}>ذخیره</button>
  </form>
</Sheet>

<style>
  .editor { display: grid; gap: var(--space-3); padding-block-end: var(--space-4); }
  label { display: grid; gap: var(--space-1); font-size: 0.9rem; }
  textarea, select { font: inherit; padding: var(--space-2); border-radius: var(--radius-control); border: 1px solid var(--md-outline-variant); background: var(--md-surface-container-low); color: var(--md-on-surface); }
  .err { margin: 0; color: var(--md-error); font-size: 0.85rem; }
  .save { min-block-size: var(--target-min); border: none; border-radius: 999px; background: var(--md-primary); color: var(--md-on-primary); font: inherit; font-weight: 700; }
</style>
