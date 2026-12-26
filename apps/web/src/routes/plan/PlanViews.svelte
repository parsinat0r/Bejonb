<script lang="ts">
  import type { Subject } from '../../lib/domain/model';
  import type { PlanFrame } from '../../lib/domain/engine/universal-plan';
  import { app } from '../../lib/state/app.svelte';
  import { planFrames, planModes, planView, type PlanMode } from '../../lib/state/plan-view.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, subjects, subjectId, returnFocus, ondate, onburnup, onclose }: {
    open: boolean;
    subjects: Subject[];
    subjectId: string | null;
    returnFocus: HTMLElement | null;
    ondate: () => void;
    onburnup: () => void;
    onclose: () => void;
  } = $props();

  const modes: Record<PlanMode, string> = { LIST: 'فهرست', CALENDAR: 'ماه', KANBAN: 'برد', REVIEW: 'مرور' };
  const frames: Record<PlanFrame, string> = { TODAY: 'روز', WEEK: 'هفته', MONTH: 'ماه', ALL: 'همه' };
  const availableModes = $derived(
    app.webPreferences.reviewBoxEnabled ? planModes : planModes.filter((m) => m !== 'REVIEW'),
  );
</script>

<Sheet {open} fit title="نمای برنامه" {returnFocus} {onclose}>
  <div class="pv-body">
    <section class="pv-sec">
      <h3>نوع نمایش</h3>
      <div class="pv-row" role="group" aria-label="نوع نمایش">
        {#each availableModes as mode (mode)}
          <button type="button" class="pv-pill" aria-pressed={planView.mode === mode}
            onclick={() => { planView.setMode(mode); onclose(); }}>
            {modes[mode]}
          </button>
        {/each}
      </div>
    </section>

    {#if planView.mode !== 'CALENDAR' && planView.mode !== 'REVIEW'}
      <section class="pv-sec">
        <h3>بازه زمانی</h3>
        <div class="pv-row" role="group" aria-label="بازه زمانی">
          {#each planFrames as frame (frame)}
            <button type="button" class="pv-pill" aria-pressed={planView.frame === frame}
              onclick={() => { planView.setFrame(frame); if (planView.mode === 'LIST') planView.setSection('day'); onclose(); }}>
              {frames[frame]}
            </button>
          {/each}
        </div>
      </section>
    {/if}

    <label class="pv-sec">
      <span>گروه</span>
      <select aria-label="فیلتر گروه" value={subjectId ?? ''}
        onchange={(e) => { planView.setSubject(e.currentTarget.value || null); onclose(); }}>
        <option value="">همه گروه‌ها</option>
        {#each subjects as subject (subject.id)}<option value={subject.id}>{subject.name}</option>{/each}
      </select>
    </label>

    <div class="pv-actions">
      <button type="button" class="pv-link" onclick={() => { planView.setSection('logbook'); onclose(); }}>انجام‌شده‌ها</button>
      <button type="button" class="pv-link" onclick={() => { onclose(); ondate(); }}>رفتن به تاریخ</button>
      <button type="button" class="pv-link" onclick={() => { onclose(); onburnup(); }}>پیشرفت تجمعی</button>
    </div>
  </div>
</Sheet>

<style>
  .pv-body { display: grid; gap: 14px; padding-block-end: 16px; }
  .pv-sec { display: grid; gap: 6px; }
  .pv-sec h3, .pv-sec span { margin: 0; font: var(--type-label-l); color: var(--md-on-surface-variant); }
  .pv-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .pv-pill {
    flex: 1 1 68px;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .pv-pill[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    border-color: transparent;
    font-weight: 700;
  }
  .pv-sec select {
    inline-size: 100%;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border-radius: var(--radius-control);
    background: var(--md-surface-container);
    font: var(--type-body-m);
  }
  .pv-actions { display: grid; gap: 6px; }
  .pv-link {
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: var(--radius-control);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    text-align: start;
    cursor: pointer;
  }
</style>
