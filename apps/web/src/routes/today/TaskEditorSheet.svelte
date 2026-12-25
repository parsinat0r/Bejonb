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
      choosingScope = false;
      closeAfterScope = false;
      subject = item?.subjectId ?? '';
      notes = item?.notes ?? '';
      confirmDiscard = false;
      const nextDraft = item
        ? { ...item, text: item.title, suggested: new Set<DraftField>(), overridden: new Set<DraftField>(), saveError: null }
        : draftFromText('', today, date);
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

<Sheet {open} {returnFocus} initialFocus={titleInput} title={item ? 'ویرایش وظیفه' : 'افزودن وظیفه'}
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
    <Pressable type="submit" form={formId} disabled={saving || !draft?.title.trim()}>ذخیره</Pressable>
  {/snippet}
  <form id={formId} onsubmit={submit}>
    <label>عنوان وظیفه
      <input bind:this={titleInput} value={draft?.text ?? ''} required enterkeyhint="done" disabled={saving}
        oninput={(event) => changeText(event.currentTarget.value)} />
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
    <label>گروه
      <select bind:value={subject} disabled={saving}>
        <option value="">عمومی</option>
        {#if subject && !groups.some((group) => group.id === subject)}<option value={subject}>عمومی (گروه قبلی)</option>{/if}
        {#each groups as group (group.id)}<option value={group.id}>{group.name}</option>{/each}
      </select>
    </label>
    <div class="fields">
      {#each fields.filter((field) => !visibleSuggestions.includes(field)) as field (field)}
        <button type="button" class="shell-action" aria-label={`${names[field]}: ${labels[field]}`}
          disabled={saving} onclick={(event) => showPicker(field, event.currentTarget)}>
          <span>{names[field]}</span>
          {#if names[field] !== labels[field]}<bdi>{labels[field]}</bdi>{/if}
        </button>
      {/each}
    </div>
    <label>یادداشت
      <textarea rows="2" bind:value={notes} disabled={saving} placeholder="جزئیات بیشتر (اختیاری)"></textarea>
    </label>
  </form>
</Sheet>

<ScopeDialog open={choosingScope} kind="save" busy={saving} error={draft?.saveError} returnFocus={saveButton}
  onselect={save} onclose={() => { choosingScope = false; }}
  onclosed={() => { if (closeAfterScope) { closeAfterScope = false; onclose(); } }} />

{#if pickerDraft}
  <DateTimeFields field={picker} open={pickerOpen} draft={pickerDraft} {today} returnFocus={pickerTrigger} onpick={apply} onclose={() => { pickerOpen = false; }} />
{/if}

<style>
  form, label { display: grid; gap: var(--space-2); }
  input, select, textarea {
    inline-size: 100%;
    min-block-size: var(--target-min);
    padding-inline: var(--space-3);
    border: 1px solid var(--md-outline);
    border-radius: var(--radius-control);
    background: var(--md-surface);
  }
  textarea { padding-block: var(--space-2); resize: vertical; }
  .chips, .fields { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .chip {
    display: flex;
    max-inline-size: 100%;
    border-radius: var(--radius-control);
    color: var(--md-on-primary-container);
    background: var(--md-primary-container);
  }
  .chip button {
    min-block-size: var(--target-min);
    min-inline-size: var(--target-min);
    padding-inline: var(--space-2);
    border: 0;
    border-radius: inherit;
    background: transparent;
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
