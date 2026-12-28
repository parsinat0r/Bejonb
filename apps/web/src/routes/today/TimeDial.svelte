<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { toAsciiDigits, toPersianDigits } from '../../lib/domain/text/digits';
  import { gestureFrame } from '../../lib/ui/gesture-frame';

  interface Props { value: string | null; onpick: (time: string | null) => void; }
  let { value, onpick }: Props = $props();

  const errorId = $props.id();
  let text = $state(untrack(() => toPersianDigits(value ?? '08:00')));
  const parsed = $derived(/^([01]\d|2[0-3]):?([0-5]\d)$/.exec(toAsciiDigits(text.trim())));
  const hour = $derived(Number(parsed?.[1] ?? '8'));
  const minute = $derived(Number(parsed?.[2] ?? '0'));
  let mode = $state<'hour' | 'minute'>('hour');
  const step = $derived(mode === 'hour' ? 12 : 60);
  const position = $derived(mode === 'hour' ? hour % 12 : minute);
  const label = $derived(mode === 'hour' ? 'ساعت' : 'دقیقه');
  let hand: HTMLElement;
  let pointer: { id: number; x: number; y: number } | null = null;

  function setTime(nextHour: number, nextMinute: number) {
    text = toPersianDigits(`${String(nextHour).padStart(2, '0')}:${String(nextMinute).padStart(2, '0')}`);
  }

  function paint(value: number) {
    hand.style.transform = `translateX(-50%) rotate(${value * 360 / step}deg)`;
  }

  const frame = gestureFrame(paint);
  onDestroy(frame.cancel);

  function pick(value: number) {
    if (mode === 'hour') setTime(value + (hour >= 12 ? 12 : 0), minute);
    else setTime(hour, value);
  }

  function dialPosition(event: PointerEvent, center: { x: number; y: number }) {
    const turn = Math.atan2(event.clientX - center.x, center.y - event.clientY) / (2 * Math.PI);
    return (Math.round(turn * step) + step) % step;
  }

  function start(event: PointerEvent & { currentTarget: HTMLDivElement }) {
    if (pointer || !event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointer = { id: event.pointerId, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    event.currentTarget.setPointerCapture(event.pointerId);
    hand.style.willChange = 'transform';
    frame.move(dialPosition(event, pointer));
  }

  function move(event: PointerEvent) {
    if (pointer?.id === event.pointerId) frame.move(dialPosition(event, pointer));
  }

  function finish(event: PointerEvent) {
    if (!pointer || pointer.id !== event.pointerId) return;
    frame.cancel();
    hand.style.removeProperty('will-change');
    hand.style.removeProperty('transform');
    const chosen = dialPosition(event, pointer);
    pointer = null;
    if (event.type !== 'pointerup') return;
    pick(chosen);
    if (mode === 'hour') mode = 'minute';
  }

  function onkey(event: KeyboardEvent) {
    const delta = event.key === 'ArrowUp' || event.key === 'ArrowRight' ? 1 :
      event.key === 'ArrowDown' || event.key === 'ArrowLeft' ? -1 : 0;
    if (delta) {
      event.preventDefault();
      pick((position + delta + step) % step);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const last = mode === 'hour' ? 0 : 59;
      pick(event.key === 'End' ? last : mode === 'hour' ? 1 : 0);
    }
  }
</script>

<form class="task-picker" onsubmit={(event) => {
  event.preventDefault();
  if (parsed) onpick(`${parsed[1]}:${parsed[2]}`);
}}>
  <label>ساعت (۲۴ ساعته)
    <input dir="ltr" type="text" bind:value={text} maxlength="5" autocomplete="off" aria-invalid={!parsed} aria-describedby={!parsed ? errorId : undefined} />
  </label>
  {#if !parsed}<p class="invalid" id={errorId}>ساعت را از ۰۰:۰۰ تا ۲۳:۵۹ وارد کن.</p>{/if}
  <div class="picker-actions">
    <button class="shell-action" type="button" aria-pressed={mode === 'hour'} onclick={() => { mode = 'hour'; }}>ساعت</button>
    <button class="shell-action" type="button" aria-pressed={mode === 'minute'} onclick={() => { mode = 'minute'; }}>دقیقه</button>
    <button class="shell-action" type="button" aria-pressed={hour < 12} onclick={() => setTime(hour % 12, minute)}>ق.ظ</button>
    <button class="shell-action" type="button" aria-pressed={hour >= 12} onclick={() => setTime(hour % 12 + 12, minute)}>ب.ظ</button>
  </div>
  <div class="dial" role="slider" tabindex="0" aria-label={label} aria-valuemin={mode === 'hour' ? 1 : 0}
    aria-valuemax={mode === 'hour' ? 12 : 59}
    aria-valuenow={mode === 'hour' ? position || 12 : position}
    aria-valuetext={toPersianDigits(mode === 'hour' ? position || 12 : position)}
    onkeydown={onkey} onpointerdown={start} onpointermove={move} onpointerup={finish}
    onpointercancel={finish} onlostpointercapture={finish}>
    <span class="hand" bind:this={hand} style:--angle={`${position * 360 / step}deg`} aria-hidden="true"></span>
    {#each Array(12) as _, index (index)}
      <span class="mark" style:--angle={`${index * 30}deg`} aria-hidden="true">
        {toPersianDigits(mode === 'hour' ? index || 12 : String(index * 5).padStart(2, '0'))}
      </span>
    {/each}
  </div>
  <div class="picker-actions">
    <button class="shell-action" type="button" onclick={() => onpick(null)}>حذف ساعت</button>
    <button class="shell-action confirm" type="submit" disabled={!parsed}>تایید</button>
  </div>
</form>

<style>
  .dial {
    position: relative;
    place-self: center;
    inline-size: min(100%, 16rem, 256px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--md-surface-container-high);
    touch-action: none;
    user-select: none;
    cursor: crosshair;
  }
  .hand, .mark { position: absolute; pointer-events: none; }
  .hand {
    inset: 11% auto auto 50%;
    width: 3px;
    height: 39%;
    border-radius: var(--radius-chip);
    background: var(--md-primary);
    transform: translateX(-50%) rotate(var(--angle));
    transform-origin: center bottom;
  }
  .mark {
    left: calc(50% + 40% * sin(var(--angle)));
    top: calc(50% - 40% * cos(var(--angle)));
    transform: translate(-50%, -50%);
    font-size: min(1em, 24px);
  }
</style>
