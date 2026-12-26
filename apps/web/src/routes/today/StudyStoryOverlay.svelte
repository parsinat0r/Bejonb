<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { addDays } from '../../lib/domain/date/gregorian';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { effectiveAgendaItems } from '../../lib/domain/engine/plan-projection';
  import { buildStoryData, STUDY_STORY_STYLES, type StudyStoryStyle } from '../../lib/story/story-data';
  import { renderStory } from '../../lib/story/story-render';
  import { app } from '../../lib/state/app.svelte';
  import type { IsoDate } from '../../lib/domain/model';
  import Icon from '../../lib/ui/Icon.svelte';

  let { initialDate, weekEnd, today, onclose }: {
    initialDate: IsoDate; weekEnd?: IsoDate; today: IsoDate; onclose: () => void;
  } = $props();

  let date = $state(untrack(() => initialDate));
  let closeButton: HTMLButtonElement;
  onMount(() => closeButton.focus({ preventScroll: true }));
  const storyDays = $derived(weekEnd
    ? Array.from({ length: 7 }, (_, index) => addDays(weekEnd, index - 6)).filter((day) => day <= initialDate)
    : []);

  let style = $state<StudyStoryStyle>('SOFT_PASTEL');
  let expanded = $state(false);
  let canvas = $state<HTMLCanvasElement>();
  let rendering = $state(false);
  let sharing = $state(false);
  let status = $state('');
  let error = $state('');
  let renderGen = 0;

  const effectiveItems = $derived(effectiveAgendaItems({
    plan: app.activePlan,
    items: app.items,
    completions: app.completions,
    overrides: Object.values(app.dayOverrides),
    today,
  }));

  const data = $derived(buildStoryData({
    date,
    today,
    items: effectiveItems,
    rawItems: app.items,
    plan: app.activePlan,
    overrides: Object.values(app.dayOverrides),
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
    status = '';
    void document.fonts.load('700 48px Estedad')
      .then(() => {
        if (gen === renderGen) return renderStory(target, currentData, currentStyle, { skipFontLoad: true });
      })
      .then(() => { if (gen === renderGen) rendering = false; })
      .catch(() => {
        if (gen === renderGen) {
          rendering = false;
          error = 'ساخت کارت ناموفق بود. دوباره تلاش کن.';
        }
      });
    return () => { renderGen++; };
  });

  async function shareOrSave() {
    if (!canvas || rendering || sharing) return;
    const filename = `bejonb-story-${date}.png`;
    sharing = true;
    status = '';
    error = '';
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas!.toBlob((b) => (b ? resolve(b) : reject(new Error('empty-blob'))), 'image/png');
      });
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: 'کارت امروزِ بجنب' });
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
  async function downloadPng() {
    if (!canvas || rendering || sharing) return;
    const filename = `bejonb-story-${date}.png`;
    sharing = true;
    status = '';
    error = '';
    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas!.toBlob((b) => (b ? resolve(b) : reject(new Error('empty-blob'))), 'image/png');
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status = 'کارت به صورت تصویر ذخیره شد.';
    } catch {
      error = 'ذخیره کارت ناموفق بود. دوباره تلاش کن.';
    } finally {
      sharing = false;
    }
  }
</script>

<div class="story-scrim" role="presentation" onclick={(e) => { if (e.target === e.currentTarget) onclose(); }}>
  <div class="story-sheet" role="dialog" aria-modal="true" aria-label="کارت امروز">
    <div class="sheet-handle" aria-hidden="true"></div>
    <header class="story-header">
      <div class="head-title">
        <span class="spark-badge" aria-hidden="true"><Icon name="sparkles" size={20} /></span>
        <h2>کارت امروز</h2>
      </div>
      <button type="button" class="close-btn" bind:this={closeButton} aria-label="بستن" onclick={onclose}>
        <Icon name="close" size={20} />
      </button>
    </header>

    <div class="story-body">
      {#if weekEnd}
        <label class="story-date">تاریخ کارت امروز
          <select bind:value={date} disabled={sharing}>
            {#each storyDays as day (day)}
              <option value={day}>{formatJalali(day, 'long')}</option>
            {/each}
            {#if !storyDays.includes(initialDate)}
              <option value={initialDate}>{formatJalali(initialDate, 'long')}</option>
            {/if}
          </select>
        </label>
      {/if}

      <div class={['canvas-wrap', { expanded }]}>
        <canvas bind:this={canvas} aria-label={data.accessibleDescription}></canvas>
        <button type="button" class="expand-btn" aria-pressed={expanded} onclick={() => { expanded = !expanded; }}>
          <Icon name={expanded ? 'expand-less' : 'expand-more'} size={18} />
          <span>{expanded ? 'کوچک‌نمایی پیش‌نمایش' : 'بزرگ‌نمایی پیش‌نمایش'}</span>
        </button>
      </div>

      <p class="story-caption">{data.accessibleDescription}</p>

      <fieldset class="style-row">
        <legend class="sr-legend">سبک کارت</legend>
        {#each STUDY_STORY_STYLES as option (option.id)}
          <label class={style === option.id ? 'style-opt is-active' : 'style-opt'}>
            <input type="radio" name="story-style" value={option.id} bind:group={style} />
            <span>{option.labelFa}</span>
          </label>
        {/each}
      </fieldset>

      {#if error}<p class="story-error" role="alert">{error}</p>{/if}
      {#if status}<p class="story-status" role="status">{status}</p>{/if}
    </div>

    <div class="story-actions">
      <button type="button" class="act-btn tonal" disabled={rendering || sharing} onclick={downloadPng}>
        <Icon name="download" size={18} />
        ذخیره
      </button>
      <button type="button" class="act-btn primary" disabled={rendering || sharing} onclick={shareOrSave}>
        <Icon name="share" size={18} />
        {rendering ? 'در حال ساخت…' : sharing ? 'در حال آماده‌سازی…' : 'اشتراک'}
      </button>
    </div>
  </div>
</div>

<style>
  .story-scrim {
    position: fixed;
    z-index: 4;
    inset: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    background: rgba(0, 0, 0, 0.32);
  }
  .story-sheet {
    inline-size: min(100%, 480px);
    max-block-size: 92dvh;
    overflow: hidden;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr) auto;
    gap: 12px;
    padding: 10px 20px max(20px, env(safe-area-inset-bottom));
    border-start-start-radius: var(--radius-hero);
    border-start-end-radius: var(--radius-hero);
    background: var(--md-surface-container-low);
    color: var(--md-on-surface);
  }
  .story-body {
    overflow: auto;
    display: grid;
    align-content: start;
    gap: 12px;
    min-block-size: 0;
  }
  .sheet-handle {
    justify-self: center;
    inline-size: 36px;
    block-size: 4px;
    border-radius: 999px;
    background: var(--md-outline-variant);
    opacity: 0.6;
  }
  .story-header { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .head-title { display: flex; align-items: center; gap: 10px; }
  .spark-badge { inline-size: 36px; block-size: 36px; display: grid; place-items: center; border-radius: 12px; background: var(--md-primary-container); color: var(--md-on-primary-container); }
  h2, p { margin: 0; }
  h2 { font: var(--type-title-m); }
  .close-btn { inline-size: 48px; block-size: 48px; display: grid; place-items: center; border: none; border-radius: 50%; background: var(--md-surface-container-high); color: var(--md-on-surface-variant); cursor: pointer; }
  .story-date { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); }
  .story-date select {
    min-block-size: var(--target-min);
    max-inline-size: 100%;
    padding-inline: var(--space-3);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    border: 1px solid var(--md-outline);
    border-radius: var(--radius-chip);
    font: inherit;
  }
  .canvas-wrap { display: grid; justify-items: center; gap: 8px; }
  canvas { inline-size: min(100%, 280px); block-size: auto; border-radius: var(--radius-card); box-shadow: 0 4px 20px rgb(0 0 0 / 0.16); transition: inline-size 180ms ease; }
  .canvas-wrap.expanded canvas { inline-size: min(100%, 440px); }
  .expand-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-m);
    cursor: pointer;
  }
  .story-caption { font: var(--type-body-s); color: var(--md-on-surface-variant); text-align: center; }
  .style-row {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    padding: 4px;
    margin: 0;
    border: 0;
    border-radius: var(--radius-control);
    background: var(--md-surface-container);
  }
  .sr-legend { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  .style-opt {
    position: relative;
    display: grid;
    place-items: center;
    min-block-size: 44px;
    padding-inline: 8px;
    border-radius: 14px;
    font: var(--type-label-m);
    color: var(--md-on-surface-variant);
    text-align: center;
    cursor: pointer;
    transition: background-color 180ms ease, color 180ms ease;
  }
  .style-opt.is-active { background: var(--md-primary-container); color: var(--md-on-primary-container); font-weight: 700; }
  .style-opt input { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
  .story-error { color: var(--md-error); font: var(--type-body-s); text-align: center; }
  .story-status { color: var(--md-primary); font: var(--type-body-s); text-align: center; }
  .story-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .act-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-block-size: 48px;
    border: none;
    border-radius: 999px;
    font: var(--type-label-l);
    font-weight: 700;
  }
  .act-btn.tonal { background: var(--md-surface-container-high); color: var(--md-on-surface); }
  .act-btn.primary { background: var(--md-primary); color: var(--md-on-primary); }
</style>
