<script lang="ts">
  import { untrack } from 'svelte';
  import { toAsciiDigits, toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  interface Props { value: number; onpick: (minutes: number) => void; }
  let { value, onpick }: Props = $props();
  const errorId = $props.id();
  let text = $state(untrack(() => toPersianDigits(value)));
  const ascii = $derived(toAsciiDigits(text.trim()));
  const minutes = $derived(/^\d{1,3}$/.test(ascii) ? Number(ascii) : 0);
  const valid = $derived(minutes >= 1 && minutes <= 360);
</script>

<form class="task-picker" onsubmit={(event) => { event.preventDefault(); if (valid) onpick(minutes); }}>
  <label>دقیقه
    <input type="text" dir="ltr" inputmode="numeric" autocomplete="off" maxlength="3"
      bind:value={text} aria-invalid={!valid} aria-describedby={!valid ? errorId : undefined} />
  </label>
  {#if !valid}<p class="invalid" id={errorId}>مدت را از ۱ تا ۳۶۰ دقیقه وارد کن.</p>{/if}
  <label>مدت زمان تخمینی
    <output>{valid ? formatDuration(minutes) : '—'}</output>
    <input dir="ltr" type="range" min="1" max="360" step="1" value={Math.min(360, Math.max(1, minutes))}
      aria-valuetext={formatDuration(Math.min(360, Math.max(1, minutes)))}
      oninput={(event) => { text = toPersianDigits(event.currentTarget.value); }} />
  </label>
  <button type="submit" class="shell-action confirm" disabled={!valid}>تایید</button>
</form>

<style>
  input[type='range'] { inline-size: 100%; margin: 0; accent-color: var(--md-primary); }
  output { color: var(--md-primary); }
</style>
