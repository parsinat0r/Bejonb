<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { DaySnapshot } from '../../lib/domain/engine/universal-plan';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';

  let { snapshot, onadd, oncap }: {
    snapshot: DaySnapshot; onadd: (trigger: HTMLElement) => void; oncap: (trigger: HTMLElement) => void;
  } = $props();
  const day = $derived(formatJalali(snapshot.date, 'long'));
  const overCap = $derived(snapshot.plannedMinutes > snapshot.capMinutes);
  const plannedRatio = $derived(snapshot.capMinutes > 0 ? Math.min(1, snapshot.plannedMinutes / snapshot.capMinutes) : 0);
  const doneRatio = $derived(snapshot.capMinutes > 0 ? Math.min(plannedRatio, snapshot.completedMinutes / snapshot.capMinutes) : 0);
</script>

<header class={{ 'over-cap': overCap }}>
  <div class="head-top">
    <div class="summary">
      <h3>{day}</h3>
      <p>کل روز: {toPersianDigits(snapshot.completedMinutes)} از {toPersianDigits(snapshot.plannedMinutes)} دقیقه انجام شده{#if overCap} · اضافه ظرفیت{/if}</p>
    </div>
    <div class="actions">
      <button class="cap-pill" data-tour="capacity" type="button" aria-label={`ویرایش ظرفیت روز، ${toPersianDigits(snapshot.capMinutes)} دقیقه ظرفیت`} onclick={(event) => oncap(event.currentTarget)}>
        {toPersianDigits(snapshot.capMinutes)} دقیقه ظرفیت
      </button>
      <button class="add-disc" type="button" aria-label={`افزودن وظیفه به ${day}`} onclick={(event) => onadd(event.currentTarget)}>
        <Icon name="plus" size={20} />
      </button>
    </div>
  </div>
  <div class="cap-meter" aria-hidden="true">
    <div class="cap-planned" style:transform={`scaleX(${plannedRatio})`}></div>
    <div class="cap-done" style:transform={`scaleX(${doneRatio})`}></div>
  </div>
</header>

<style>
  header { display: grid; gap: 8px; padding-block-start: 8px; }
  .head-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .summary { min-inline-size: 0; }
  h3, p { margin: 0; overflow-wrap: anywhere; }
  h3 { font: var(--type-title-m); font-weight: 700; }
  p { font: var(--type-body-s); color: var(--md-on-surface-variant); }
  header.over-cap p { color: var(--md-error); }
  .actions { display: flex; align-items: center; gap: 6px; }
  .cap-pill {
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-m);
    cursor: pointer;
  }
  .add-disc {
    display: grid;
    place-items: center;
    min-inline-size: var(--target-min);
    min-block-size: var(--target-min);
    border: 0;
    border-radius: 50%;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    cursor: pointer;
  }
  .cap-meter {
    position: relative;
    block-size: 6px;
    border-radius: 999px;
    background: var(--md-surface-container-highest);
    overflow: hidden;
  }
  .cap-planned, .cap-done {
    position: absolute;
    inset: 0;
    transform-origin: right center;
    border-radius: 999px;
    transition: transform 180ms ease;
  }
  .cap-planned { background: var(--md-primary); }
  header.over-cap .cap-planned { background: var(--md-error); }
  .cap-done { background: var(--md-secondary); }
</style>
