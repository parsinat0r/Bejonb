<script lang="ts">
  import Sheet from './Sheet.svelte';
  import { app } from '../state/app.svelte';
  import { activeSubjects, applySubject } from '../domain/engine/goal-selectors';
  import type { Subject } from '../domain/model';
  import { subjectColors, subjectIcons } from '../theme/subject-tokens';
  import Icon from './Icon.svelte';

  let { open, returnFocus, onclose }: { open: boolean; returnFocus: HTMLElement | null; onclose: () => void } = $props();
  const groups = $derived(app.repository ? activeSubjects(app.repository) : []);
  let editing = $state.raw<Subject>();
  let name = $state('');
  let color = $state(0);
  let icon = $state('book');
  let error = $state('');
  let busy = $state(false);
  let confirm = $state(false);

  function pick(subject?: Subject) {
    editing = subject;
    name = subject?.name ?? '';
    color = subject?.colorTokenIndex ?? 0;
    icon = subject?.iconKey ?? 'book';
    error = '';
    confirm = false;
  }

  async function save(remove = false) {
    const repo = app.repository;
    if (!repo || busy || (!remove && !name.trim())) return;
    busy = true;
    error = '';
    try {
      if (remove && editing) await repo.saveSubject({ ...editing, deletedAt: Date.now() });
      else await applySubject(repo, {
        id: editing?.id, name, colorTokenIndex: color, iconKey: icon,
        sortOrder: editing?.sortOrder ?? Math.max(-1, ...groups.map((group) => group.sortOrder)) + 1,
        dailyTargetMinutes: editing?.dailyTargetMinutes ?? null, weeklyTargetMinutes: editing?.weeklyTargetMinutes ?? null,
      });
      pick();
    } catch { error = 'ذخیره نشد. دوباره تلاش کن.'; }
    finally { busy = false; }
  }
</script>

<Sheet {open} {returnFocus} title="مدیریت گروه‌ها" onclose={() => { if (!busy) { pick(); onclose(); } }}>
  <div class="group-list">
    {#each groups as group (group.id)}
      <button class="shell-action" type="button" disabled={busy} aria-pressed={editing?.id === group.id}
        onclick={() => pick(group)}>
        <Icon name={subjectIcons.find(([key]) => key === group.iconKey)?.[2] ?? 'book'} size={18} />
        {group.name}
      </button>
    {/each}
    {#if editing}<button class="shell-action" type="button" disabled={busy} onclick={() => pick()}>گروه جدید</button>{/if}
  </div>
  <form class="task-picker" onsubmit={(event) => { event.preventDefault(); void save(); }}>
    <label>نام گروه<input required maxlength="100" bind:value={name} disabled={busy} /></label>
    <label>رنگ گروه<select bind:value={color} disabled={busy}>
      {#each subjectColors as [label], index (label)}<option value={index}>{label}</option>{/each}
    </select></label>
    <label>نشان گروه<select bind:value={icon} disabled={busy}>
      {#each subjectIcons as [key, label] (key)}<option value={key}>{label}</option>{/each}
    </select></label>
    {#if error}<p role="alert">{error}</p>{/if}
    <button class="shell-action confirm" type="submit" disabled={busy || !name.trim()}>ذخیره گروه</button>
    {#if editing}
      {#if confirm}
        <p>وظیفه‌های این گروه در برنامه می‌مانند.</p>
        <button class="shell-action" type="button" disabled={busy} onclick={() => { confirm = false; }}>انصراف</button>
        <button class="shell-action destructive" type="button" disabled={busy} onclick={() => save(true)}>تایید حذف گروه</button>
      {:else}
        <button class="shell-action destructive" type="button" disabled={busy} onclick={() => { confirm = true; }}>حذف گروه</button>
      {/if}
    {/if}
  </form>
</Sheet>

<style>
  .group-list { display:flex; flex-wrap:wrap; gap:var(--space-2); margin-block-end:var(--space-3); }
  p { margin: 0; }
  .destructive, [role='alert'] { color:var(--md-error); }
</style>
