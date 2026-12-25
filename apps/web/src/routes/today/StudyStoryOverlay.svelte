<script lang="ts">
  import { buildStoryData, STUDY_STORY_STYLES, type StudyStoryStyle } from '../../lib/story/story-data';
  import { renderStory } from '../../lib/story/story-render';
  import { app } from '../../lib/state/app.svelte';
  import type { IsoDate } from '../../lib/domain/model';
  import Icon from '../../lib/ui/Icon.svelte';

  let { date, today, onclose }: {
    date: IsoDate; today: IsoDate; onclose: () => void;
  } = $props();

  let style = $state<StudyStoryStyle>('SOFT_PASTEL');
  let canvas = $state<HTMLCanvasElement>();
  let rendering = $state(false);
  let sharing = $state(false);
  let status = $state('');
  let error = $state('');
  let renderGen = 0;

  const data = $derived(buildStoryData({
    date,
    today,
    items: app.items,
    completions: Object.values(app.completions),
    sessions: app.sessions,
    subjects: app.subjects,
  }));

  $effect(() => {
    const target = canvas;
    const currentStyle = style;
    const currentData = data;
    if (!target) return;
    const gen = ++renderGen;
    rendering = true;
    error = '';
    void renderStory(target, currentData, currentStyle)
      .then(() => { if (gen === renderGen) rendering = false; })
      .catch(() => {
        if (gen === renderGen) {
          rendering = false;
          error = 'ساخت کارت ناموفق بود. دوباره تلاش کن.';
        }
      });
  });

  async function shareOrSave() {
    if (!canvas || rendering || sharing) return;
    sharing = true;
    status = '';
    error = '';
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas!.toBlob((b) => (b ? resolve(b) : reject(new Error('empty-blob'))), 'image/png');
      });
      const filename = `bejonb-story-${date}.png`;
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'داستان مطالعه بجنب' });
          status = 'کارت آماده اشتراک شد.';
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status = 'کارت به صورت تصویر ذخیره شد.';
    } catch {
      error = 'ذخیره یا اشتراک کارت ناموفق بود. دوباره تلاش کن.';
    } finally {
      sharing = false;
    }
  }
</script>

<div class="story-overlay" role="dialog" aria-modal="true" aria-label="داستان مطالعه">
  <header class="story-header">
    <h2>داستان مطالعه</h2>
    <button type="button" class="shell-action" aria-label="بستن" onclick={onclose}>
      <Icon name="close" />
    </button>
  </header>

  <p class="story-caption">{data.accessibleDescription}</p>

  <div class="canvas-wrap">
    <canvas bind:this={canvas} aria-label={data.accessibleDescription}></canvas>
  </div>

  <fieldset class="style-row">
    <legend>سبک کارت</legend>
    {#each STUDY_STORY_STYLES as option (option.id)}
      <label class="style-opt">
        <input type="radio" name="story-style" value={option.id} bind:group={style} />
        <span>{option.labelFa}</span>
      </label>
    {/each}
  </fieldset>

  {#if error}<p class="story-error" role="alert">{error}</p>{/if}
  {#if status}<p class="story-status" role="status">{status}</p>{/if}

  <div class="story-actions">
    <button type="button" class="shell-action primary" disabled={rendering || sharing} onclick={shareOrSave}>
      {rendering ? 'در حال ساخت…' : sharing ? 'در حال آماده‌سازی…' : 'اشتراک یا ذخیره'}
    </button>
  </div>
</div>

<style>
  .story-overlay {
    position: fixed;
    z-index: 3;
    inset: 0;
    overflow: auto;
    display: grid;
    align-content: start;
    gap: var(--space-3);
    padding-block: max(var(--space-4), env(safe-area-inset-top)) max(var(--space-6), env(safe-area-inset-bottom));
    padding-inline: max(var(--space-4), env(safe-area-inset-left), env(safe-area-inset-right));
    background: var(--md-background);
    color: var(--md-on-background);
  }
  .story-header { display: flex; justify-content: space-between; align-items: center; }
  h2, p { margin: 0; }
  .story-caption { font-size: 0.9rem; color: var(--md-on-surface-variant); }
  .canvas-wrap { display: grid; justify-items: center; }
  canvas { inline-size: min(100%, 320px); block-size: auto; border-radius: var(--radius-card); }
  .style-row { display: flex; flex-wrap: wrap; gap: var(--space-2); border: 0; padding: 0; margin: 0; }
  .style-row legend { font-size: 0.85rem; color: var(--md-on-surface-variant); margin-block-end: var(--space-1); }
  .style-opt { display: inline-flex; align-items: center; gap: var(--space-1); min-block-size: var(--target-min); }
  .story-error { color: var(--md-error); }
  .story-status { color: var(--md-primary); }
  .story-actions { display: flex; justify-content: stretch; }
  .primary { flex: 1; background: var(--md-primary); color: var(--md-on-primary); }
</style>
