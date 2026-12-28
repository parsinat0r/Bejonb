<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import type { EditScope } from '../../lib/domain/engine/task-actions';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import type TaskEditorSheet from './TaskEditorSheet.svelte';
  import type { TodayOccurrence } from './today-selectors';

  let {
    editorOpen, editorDate, editorToday, editingItem, editorTrigger, busy, onsave, oncloseEditor,
    rowScopeOpen, rowAction, rowError, onselectScope, oncloseScope,
    manager, managerTrigger, oncloseManager,
  }: {
    editorOpen: boolean;
    editorDate: IsoDate;
    editorToday: IsoDate;
    editingItem: StudyItem | null;
    editorTrigger: HTMLElement | null;
    busy: boolean;
    onsave: ComponentProps<typeof TaskEditorSheet>['onsave'];
    oncloseEditor: () => void;
    rowScopeOpen: boolean;
    rowAction: { kind: 'delete' | 'snooze'; row: TodayOccurrence; date: string; trigger: HTMLElement } | undefined;
    rowError: string;
    onselectScope: (scope: EditScope) => void;
    oncloseScope: () => void;
    manager: 'groups' | 'goals' | null;
    managerTrigger: HTMLElement | null;
    oncloseManager: () => void;
  } = $props();

  let editor = $state<Promise<typeof import('./TaskEditorSheet.svelte')>>();
  let scopeDialog = $state<Promise<typeof import('./ScopeDialog.svelte')>>();
  let groupSheet = $state<Promise<typeof import('../../lib/ui/SubjectManagerSheet.svelte')>>();
  let goalSheet = $state<Promise<typeof import('../../lib/ui/GoalEditorSheet.svelte')>>();

  $effect(() => { if (editorOpen) editor ??= import('./TaskEditorSheet.svelte'); });
  $effect(() => { if (rowScopeOpen) scopeDialog ??= import('./ScopeDialog.svelte'); });
  $effect(() => { if (manager === 'groups') groupSheet ??= import('../../lib/ui/SubjectManagerSheet.svelte'); });
  $effect(() => { if (manager === 'goals') goalSheet ??= import('../../lib/ui/GoalEditorSheet.svelte'); });
</script>

{#snippet loadError(onretry: () => void, ondismiss: () => void)}
  <div class="editor-load-error" role="alert">
    <span>این بخش باز نشد.</span>
    <div class="load-error-actions">
      <button type="button" class="shell-action" onclick={onretry}>تلاش دوباره</button>
      <button type="button" class="shell-action" onclick={ondismiss}>بستن</button>
    </div>
  </div>
{/snippet}

{#if editor}
  {#await editor then { default: Editor }}
    <Editor open={editorOpen} date={editorDate} today={editorToday} item={editingItem} returnFocus={editorTrigger}
      {onsave} onclose={oncloseEditor} />
  {:catch}
    {@render loadError(
      () => { editor = import('./TaskEditorSheet.svelte'); },
      () => { editor = undefined; oncloseEditor(); editorTrigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}

{#if rowAction && scopeDialog}
  {#await scopeDialog then { default: Scope }}
    <Scope open={rowScopeOpen} kind={rowAction.kind} recurring={isRecurring(rowAction.row.item)}
      {busy} error={rowError} returnFocus={rowAction.trigger}
      onselect={onselectScope} onclose={oncloseScope} />
  {:catch}
    {@render loadError(
      () => { scopeDialog = import('./ScopeDialog.svelte'); },
      () => { scopeDialog = undefined; oncloseScope(); rowAction?.trigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}

{#if groupSheet}
  {#await groupSheet then { default: GroupSheet }}
    <GroupSheet open={manager === 'groups'} returnFocus={managerTrigger} onclose={oncloseManager} />
  {:catch}
    {@render loadError(
      () => { groupSheet = import('../../lib/ui/SubjectManagerSheet.svelte'); },
      () => { groupSheet = undefined; oncloseManager(); managerTrigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}

{#if goalSheet}
  {#await goalSheet then { default: GoalSheet }}
    <GoalSheet open={manager === 'goals'} today={editorToday} returnFocus={managerTrigger} onclose={oncloseManager} />
  {:catch}
    {@render loadError(
      () => { goalSheet = import('../../lib/ui/GoalEditorSheet.svelte'); },
      () => { goalSheet = undefined; oncloseManager(); managerTrigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}

<style>
  .editor-load-error {
    position: fixed;
    z-index: 3;
    inset-block-end: 6rem;
    inset-inline: var(--space-4);
    margin: 0;
    padding: var(--space-3);
    background: var(--md-error-container);
    color: var(--md-on-error-container);
    border-radius: var(--radius-control);
  }
  .load-error-actions { display: flex; gap: var(--space-2); margin-block-start: var(--space-2); }
</style>
