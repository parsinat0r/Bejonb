<script lang="ts">
  import type { Snippet } from 'svelte';
  import { SPRING_FALLBACK_EASE, springDurationMs, springEasing } from '../motion/spring';
  import { reducedMotion, springs } from '../motion/motion-tokens';
  import { play } from '../motion/waapi';

  interface Props {
    onclick?: (event: MouseEvent) => void;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    class?: string;
    form?: string;
    children?: Snippet;
  }

  let { onclick, disabled = false, type = 'button', class: className = '', form, children }: Props =
    $props();

  let button: HTMLButtonElement | undefined = $state();
  // Plain variable: pointer handlers never write Svelte state or trigger re-renders.
  let isPressed = false;

  const PRESSED_TRANSFORM = 'scale(0.94)';
  const RELEASED_TRANSFORM = 'scale(1)';

  function cancelRunningAnimations(): void {
    if (!button || typeof button.getAnimations !== 'function') return;
    for (const animation of button.getAnimations()) animation.cancel();
  }

  function press(event: PointerEvent): void {
    if (disabled || !button) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    cancelRunningAnimations();
    isPressed = true;
    if (reducedMotion()) {
      button.style.transform = '';
      return;
    }
    button.style.transform = PRESSED_TRANSFORM;
  }

  function release(): void {
    if (!isPressed || !button) return;
    isPressed = false;
    cancelRunningAnimations();
    // Removing the inline press transform exposes the natural scale(1) base;
    // WAAPI only bridges from the pressed pose back to that base.
    button.style.transform = '';
    // Consult reduced motion at release time, never cached at startup.
    if (reducedMotion()) return;
    const easing = springEasing(springs.snappy);
    const duration =
      easing === SPRING_FALLBACK_EASE ? 180 : Math.ceil(springDurationMs(springs.snappy));
    const keyframes: Keyframe[] = [
      { transform: PRESSED_TRANSFORM },
      { transform: RELEASED_TRANSFORM },
    ];
    void play(button, keyframes, { duration, easing });
  }

  function undoPress(): void {
    isPressed = false;
    if (!button) return;
    cancelRunningAnimations();
    button.style.transform = '';
  }

  $effect(() => {
    return () => {
      cancelRunningAnimations();
    };
  });
</script>

<button
  bind:this={button}
  {type}
  {form}
  {disabled}
  class={`pressable ${className}`.trim()}
  onclick={(event) => onclick?.(event)}
  onpointerdown={press}
  onpointerup={release}
  onpointercancel={undoPress}
  onpointerleave={() => {
    if (isPressed) undoPress();
  }}
  onblur={() => {
    if (isPressed) undoPress();
  }}
>
  {@render children?.()}
</button>

<style>
  .pressable {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-block-size: var(--target-min);
    min-inline-size: var(--target-min);
    padding-block: var(--space-2);
    padding-inline: var(--space-5);
    border: 0;
    border-radius: var(--radius-control);
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: inherit;
    font-weight: 700;
    line-height: 1.4;
    cursor: pointer;
    touch-action: manipulation;
    transform-origin: center;
    -webkit-tap-highlight-color: transparent;
  }

  .pressable:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .pressable:focus-visible {
    outline: 2px solid var(--md-secondary);
    outline-offset: 2px;
  }

  @media (hover: hover) {
    .pressable:hover:not(:disabled) {
      opacity: 0.92;
    }
  }
</style>
