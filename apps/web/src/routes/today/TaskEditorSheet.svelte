<script lang="ts">
  import { app } from '../../lib/state/app.svelte';
  import { activeSubjects } from '../../lib/domain/engine/goal-selectors';
  import { untrack } from 'svelte';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import type { EditScope } from '../../lib/domain/engine/task-actions';
  import { addDays } from '../../lib/domain/date/gregorian';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate, RecurrenceRule, StudyItem } from '../../lib/domain/model';
  import { draftFromText, overrideField, syncDraft } from '../../lib/domain/task-draft';
  import type { DraftField, DraftOverride, TaskDraft } from '../../lib/domain/task-draft';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';
  import Icon from '../../lib/ui/Icon.svelte';
  import Pressable from '../../lib/ui/Pressable.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import ScopeDialog from './ScopeDialog.svelte';
  import DateTimeFields from './DateTimeFields.svelte';

  type TaskFields = Pick<StudyItem, 'title' | 'subjectId' | 'scheduledDate' | 'scheduledTime' | 'estimatedMinutes' | 'priority' | 'recurrence'> & { notes?: string };

  let { open, date, today, item, returnFocus, onsave, onclose }: {
    open: boolean;
    date: IsoDate;
    today: IsoDate;
    item: StudyItem | null;
    returnFocus: HTMLElement | null;
    onsave: (fields: TaskFields, itemId: string | undefined, scope: EditScope, date: IsoDate) => Promise<void>;
    onclose: () => void;
  } = $props();

  const formId = $props.id();
  let titleInput = $state<HTMLInputElement>();
  let draft = $state.raw<TaskDraft>();
  let subject = $state('');
  let notes = $state('');
  let initialSignature = $state('');
  let confirmDiscard = $state(false);
  const groups = $derived(app.repository ? activeSubjects(app.repository) : []);
  const currentSignature = $derived(draft ? JSON.stringify({
    title: draft.title,
    notes,
    subject,
    scheduledDate: draft.scheduledDate,
    scheduledTime: draft.scheduledTime,
    estimatedMinutes: draft.estimatedMinutes,
    priority: draft.priority,
    recurrence: draft.recurrence,
  }) : '');
  const isDirty = $derived(Boolean(draft) && currentSignature !== initialSignature);

  function requestClose() {
    if (saving || choosingScope) return;
    if (isDirty) {
      confirmDiscard = true;
      return;
    }
    onclose();
  }
  let saving = $state(false);
  let choosingScope = $state(false);
  let closeAfterScope = false;
  let saveButton = $state<HTMLElement | null>(null);
  let picker = $state<DraftField>('date');
  let pickerOpen = $state(false);
  let showDetails = $state(false);
  let pickerTrigger = $state<HTMLElement>();

  const names = { date: 'تاریخ', time: 'ساعت', duration: 'مدت', priority: 'اولویت', recurrence: 'تکرار' };
  const fields: DraftField[] = ['date', 'time', 'duration', 'priority', 'recurrence'];
  const priorityLabels = { P1: 'فوری', P2: 'بالا', P3: 'متوسط', P4: 'عادی' };
  const clear: Record<DraftField, DraftOverride> = {
    date: { field: 'date', value: null },
    time: { field: 'time', value: null },
    duration: { field: 'duration', value: 25 },
    priority: { field: 'priority', value: 'P4' },
    recurrence: { field: 'recurrence', value: null },
  };
  const visibleSuggestions = $derived(draft && item === null
    ? fields.filter((field) => draft?.suggested.has(field) || draft?.overridden.has(field)) : []);
  const pickerDraft = $derived(draft && item && isRecurring(item) && !draft.overridden.has('date')
    ? { ...draft, scheduledDate: date } : draft);
  const labels = $derived(draft ? {
    date: dateLabel(pickerDraft?.scheduledDate ?? null),
    time: draft.scheduledTime === null ? 'ساعت' : toPersianDigits(draft.scheduledTime),
    duration: formatDuration(draft.estimatedMinutes),
    priority: priorityLabels[draft.priority],
    recurrence: repeatLabel(draft.recurrence),
  } : names);
  const summary = $derived(visibleSuggestions.filter((field) => !draft?.overridden.has(field))
    .map((field) => labels[field]).join('، '));

  $effect(() => {
    if (!open) return;
    untrack(() => {
      pickerOpen = false;
      showDetails = false;
      choosingScope = false;
      closeAfterScope = false;
      subject = item?.subjectId ?? '';
      notes = item?.notes ?? '';
      confirmDiscard = false;
      const nextDraft = item
        ? { ...item, text: item.title, suggested: new Set<DraftField>(), overridden: new Set<DraftField>(), saveError: null }
        : date
          ? draftFromText('', today, date)
          : overrideField(draftFromText('', today, today), { field: 'date', value: null });
      draft = nextDraft;
      initialSignature = JSON.stringify({
        title: nextDraft.title,
        notes,
        subject,
        scheduledDate: nextDraft.scheduledDate,
        scheduledTime: nextDraft.scheduledTime,
        estimatedMinutes: nextDraft.estimatedMinutes,
        priority: nextDraft.priority,
        recurrence: nextDraft.recurrence,
      });
    });
  });

  function dateLabel(value: IsoDate | null): string {
    if (value === null) return 'صندوق';
    if (value === today) return 'امروز';
    if (value === addDays(today, 1)) return 'فردا';
    return formatJalali(value, 'short');
  }

  function repeatLabel(rule: RecurrenceRule | null): string {
    if (rule?.intervalHours != null) return `هر ${toPersianDigits(rule.intervalHours)} ساعت`;
    switch (rule?.type) {
      case 'DAILY': return 'هر روز';
      case 'WEEKDAYS': return 'روزهای کاری';
      case 'SPECIFIC_DAYS': return `روزهای ${rule.daysOfWeek.map((day) => ['دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه', 'یکشنبه'][day - 1]).join('، ')}`;
      case 'WEEKLY': return 'هر هفته';
      case 'MONTHLY': return rule.dayOfMonth ? `${toPersianDigits(rule.dayOfMonth)} ام هر ماه` : 'هر ماه';
      case 'INTERVAL_DAYS': return `هر ${toPersianDigits(rule.intervalDays)} روز`;
      default: return 'یک‌بار';
    }
  }

  function changeText(text: string) {
    if (!draft) return;
    draft = item
      ? { ...draft, title: text, text, saveError: null }
      : syncDraft(draft, text, today, date);
  }

  function showPicker(field: DraftField, trigger: HTMLElement) {
    picker = field;
    pickerTrigger = trigger;
    pickerOpen = true;
  }

  function apply(change: DraftOverride) {
    if (!draft) return;
    draft = overrideField(draft, change);
    pickerOpen = false;
  }

  function reapply(field: DraftField) {
    if (!draft) return;
    const overridden = new Set(draft.overridden);
    overridden.delete(field);
    draft = syncDraft({ ...draft, overridden }, draft.text, today, date);
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!draft?.title.trim() || saving || choosingScope) return;
    if (item && isRecurring(item)) {
      draft = { ...draft, saveError: null };
      saveButton = event.submitter ?? titleInput ?? null;
      choosingScope = true;
    } else {
      void save('ALL');
    }
  }

  async function save(scope: EditScope) {
    if (!draft?.title.trim() || saving) return;
    const { title, scheduledDate, scheduledTime, estimatedMinutes, priority, recurrence } = draft;
    saving = true;
    draft = { ...draft, saveError: null };
    try {
      await onsave({ title, subjectId: subject || null, scheduledDate, scheduledTime, estimatedMinutes, priority, recurrence, notes }, item?.id, scope, date);
      if (choosingScope) {
        closeAfterScope = true;
        choosingScope = false;
      } else {
        onclose();
      }
    } catch {
      draft = { ...draft, saveError: 'ذخیره نشد. دوباره تلاش کن.' };
    } finally {
      saving = false;
    }
  }
</script>

<Sheet {open} fit {returnFocus} initialFocus={titleInput} title={item ? 'ویرایش وظیفه' : 'افزودن وظیفه'}
  onclose={requestClose}>
  {#snippet footer()}
    {#if confirmDiscard}
      <div class="discard-bar" role="alertdialog" aria-label="تایید بستن">
        <span>تغییرات ذخیره نشده.</span>
        <div class="discard-actions">
          <button type="button" class="shell-action" onclick={() => { confirmDiscard = false; }}>ادامه ویرایش</button>
          <button type="button" class="shell-action danger" onclick={() => { confirmDiscard = false; onclose(); }}>صرف‌نظر</button>
        </div>
      </div>
    {/if}
    {#if draft?.saveError}<p class="save-error" role="alert">{draft.saveError}</p>{/if}
    <div class="editor-footer-row">
      <label class="group-pill" data-tour="subject">
        <Icon name="folder-open" size={16} />
        <span class="sr-label">گروه</span>
        <select bind:value={subject} disabled={saving} form={formId}>
          <option value="">عمومی</option>
          {#if subject && !groups.some((group) => group.id === subject)}<option value={subject}>عمومی (گروه قبلی)</option>{/if}
          {#each groups as group (group.id)}<option value={group.id}>{group.name}</option>{/each}
        </select>
      </label>
      <span data-tour="save"><Pressable type="submit" form={formId} class="save-pill" disabled={saving || !draft?.title.trim()}>
        <Icon name="arrow-upward" size={20} />
        <span>ذخیره</span>
      </Pressable></span>
    </div>
  {/snippet}
  <form id={formId} onsubmit={submit}>
    <label class="bare-field">
      <span class="field-label">عنوان وظیفه</span>
      <input class="title-input" data-tour="title" bind:this={titleInput} value={draft?.text ?? ''} required enterkeyhint="done" disabled={saving}
        placeholder="مثلاً: مرور فصل اول زیست..."
        oninput={(event) => changeText(event.currentTarget.value)} />
    </label>
    <label class="bare-field">
      <span class="sr-label">یادداشت</span>
      <textarea class="notes-input" rows="2" bind:value={notes} disabled={saving} placeholder="جزئیات بیشتر (اختیاری)"></textarea>
    </label>
    {#if item === null}
      {#if visibleSuggestions.length}
        <div class="chips" role="group" aria-label="پیشنهادها">
          {#each visibleSuggestions as field (field)}
            <div class="chip">
              <button type="button" disabled={saving} onclick={(event) => showPicker(field, event.currentTarget)}>{labels[field]}</button>
              {#if draft?.overridden.has(field)}
                <button type="button" aria-label={`اعمال مجدد ${names[field]}`} disabled={saving} onclick={() => reapply(field)}>
                  <Icon name="review" size={18} />
                </button>
              {:else}
                <button type="button" aria-label={`حذف ${names[field]} پیشنهادی`} disabled={saving} onclick={() => apply(clear[field])}>
                  <Icon name="close" size={18} />
                </button>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
      <p class="visually-hidden" aria-live="polite" aria-atomic="true">{summary}</p>
    {/if}
    {#snippet fieldButtons(options: DraftField[])}
      {#each options.filter((field) => !visibleSuggestions.includes(field)) as field (field)}
        <button type="button" class="field-chip" aria-label={`${names[field]}: ${labels[field]}`}
          disabled={saving} onclick={(event) => showPicker(field, event.currentTarget)}>
          <Icon name={field === 'date' ? 'calendar-today' : field === 'time' ? 'clock' : field === 'duration' ? 'schedule' : field === 'priority' ? 'flag' : 'repeat'} size={15} />
          <span>{names[field]}</span>
          {#if names[field] !== labels[field]}<bdi>{labels[field]}</bdi>{/if}
        </button>
      {/each}
    {/snippet}
    <div class="fields" data-tour="when">
      {@render fieldButtons(['date', 'time', 'duration'])}
    </div>
    <details bind:open={showDetails} data-tour="details">
      <summary>
        جزئیات <span>· اولویت {labels.priority} · {labels.recurrence}</span>
      </summary>
      <div class="detail-fields">
        {@render fieldButtons(['priority', 'recurrence'])}
        {#if visibleSuggestions.includes('priority') && visibleSuggestions.includes('recurrence')}
          <p>اولویت و تکرار رو از پیشنهادها تغییر بده.</p>
        {/if}
      </div>
    </details>
  </form>
</Sheet>

<ScopeDialog open={choosingScope} kind="save" busy={saving} error={draft?.saveError} returnFocus={saveButton}
  onselect={save} onclose={() => { choosingScope = false; }}
  onclosed={() => { if (closeAfterScope) { closeAfterScope = false; onclose(); } }} />

{#if pickerDraft}
  <DateTimeFields field={picker} open={pickerOpen} draft={pickerDraft} {today} returnFocus={pickerTrigger} onpick={apply} onclose={() => { pickerOpen = false; }} />
{/if}

<style>
  form { display: grid; gap: 10px; }
  .bare-field { display: grid; gap: 0; }
  .sr-label { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  .title-input, .notes-input {
    inline-size: 100%;
    padding-inline: 2px;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--md-on-surface);
  }
  .title-input {
    min-block-size: var(--target-min);
    font: var(--type-title-l);
    border-block-end: 1.5px solid color-mix(in srgb, var(--md-outline-variant) 45%, transparent);
  }
  .title-input:focus-visible { outline: none; border-block-end: 2px solid var(--md-primary); }
  .notes-input {
    padding-block: 6px;
    font: var(--type-body-l);
    color: var(--md-on-surface-variant);
    resize: vertical;
  }
  .notes-input:focus-visible { outline: 2px solid var(--md-primary); outline-offset: 2px; border-radius: 8px; }
  .field-label { font: var(--type-label-l); color: var(--md-on-surface-variant); }
  .chips, .fields, .detail-fields { display: flex; flex-wrap: wrap; gap: 6px; padding-block-end: 2px; }
  .fields:empty { display: none; }
  summary { align-content: center; min-block-size: var(--target-min); cursor: pointer; font: var(--type-label-l); }
  summary span { color: var(--md-on-surface-variant); }
  .field-chip, .chip { max-inline-size: 100%; overflow-wrap: anywhere; }
  .chip button { min-width: 0; overflow-wrap: anywhere; }
  .editor-footer-row { flex-wrap: wrap; }
  .group-pill { max-inline-size: 100%; }
  .group-pill select { min-inline-size: 0; }
  .field-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: none;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 60%, transparent);
    border-radius: var(--radius-chip);
    background: var(--md-surface-container);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .field-chip :global(svg) { color: var(--md-primary); }
  .editor-footer-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    inline-size: 100%;
    padding-block-start: 10px;
    border-block-start: 1px solid color-mix(in srgb, var(--md-outline-variant) 35%, transparent);
  }
  .group-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: var(--target-min);
    padding-inline: 12px 4px;
    border-radius: var(--radius-chip);
    background: var(--md-surface-container);
    color: var(--md-on-surface-variant);
  }
  .group-pill select {
    border: 0;
    background: transparent;
    padding-inline: 4px 10px;
    min-block-size: var(--target-min);
    font: var(--type-label-l);
    color: var(--md-on-surface);
  }
  :global(.save-pill) {
    border-radius: 999px !important;
    padding-inline: 18px !important;
  }
  .chip {
    display: flex;
    flex: none;
    border-radius: var(--radius-chip);
    color: var(--md-on-secondary-container);
    background: var(--md-secondary-container);
  }
  .chip button {
    min-block-size: var(--target-min);
    min-inline-size: var(--target-min);
    padding-inline: 10px;
    border: 0;
    border-radius: inherit;
    background: transparent;
    font: var(--type-label-l);
    overflow-wrap: anywhere;
  }
  .fields button {
    text-align: start;
    overflow-wrap: anywhere;
  }
  .fields span { color: var(--md-on-surface-variant); }
  .visually-hidden {
    position: absolute;
    block-size: 1px;
    inline-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .save-error { margin: 0 0 var(--space-2); color: var(--md-error); }
  .discard-bar { display: grid; gap: var(--space-2); margin-block-end: var(--space-2); padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); background: var(--md-error-container); color: var(--md-on-error-container); }
  .discard-actions { display: flex; gap: var(--space-2); }
  .discard-actions .danger { color: var(--md-error); font-weight: 600; }
</style>
