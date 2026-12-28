<script lang="ts">
  import type { AmbientMode } from '../../lib/services/focus-media';
  import { focusView } from '../../lib/state/focus-view.svelte';
  import Icon, { type IconName } from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, returnFocus, onclose }: {
    open: boolean;
    returnFocus?: HTMLElement | null;
    onclose: () => void;
  } = $props();

  const items: Array<{ id: AmbientMode; label: string; icon: IconName }> = [
    { id: 'off', label: 'خاموش', icon: 'volume-off' },
    { id: 'rain', label: 'باران', icon: 'water-drop' },
    { id: 'brown', label: 'قهوه‌ای', icon: 'graphic-eq' },
    { id: 'white', label: 'سفید', icon: 'graphic-eq' },
    { id: 'wind', label: 'باد', icon: 'air' },
  ];
</script>

<Sheet {open} title="صدای تمرکز" {returnFocus} {onclose}>
  <div class="sound-sheet">
    <div class="sound-list" role="group" aria-label="انتخاب صدای محیطی">
      {#each items as item (item.id)}
        <button
          type="button"
          class={focusView.ambient === item.id ? 'sound-row is-active' : 'sound-row'}
          aria-pressed={focusView.ambient === item.id}
          onclick={() => void focusView.selectAmbient(item.id)}
        >
          <Icon name={item.icon} size={20} />
          <span class="sound-label">{item.label}</span>
          {#if focusView.ambient === item.id}
            <Icon name="check" size={18} />
          {/if}
        </button>
      {/each}
    </div>

    <button
      type="button"
      class="mute-row"
      aria-pressed={focusView.soundMuted}
      onclick={() => void focusView.toggleMute()}
    >
      <Icon name={focusView.soundMuted ? 'volume-off' : 'volume-up'} size={20} />
      <span>{focusView.soundMuted ? 'پخش صدا' : 'بی‌صدا'}</span>
    </button>

    {#if focusView.soundError}
      <p class="sound-err" role="alert">{focusView.soundError}</p>
    {/if}
  </div>
</Sheet>

<style>
  .sound-sheet { display: grid; gap: 12px; padding-block-end: 8px; }
  .sound-list { display: grid; gap: var(--radius-join-gap); }
  .sound-row {
    display: flex;
    align-items: center;
    gap: 12px;
    min-block-size: 48px;
    padding-inline: 16px;
    border: none;
    border-radius: var(--radius-join-inner);
    background: var(--md-surface-container);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    text-align: start;
  }
  .sound-row:first-child { border-start-start-radius: var(--radius-card); border-start-end-radius: var(--radius-card); }
  .sound-row:last-child { border-end-start-radius: var(--radius-card); border-end-end-radius: var(--radius-card); }
  .sound-row.is-active { background: var(--md-primary-container); color: var(--md-on-primary-container); font-weight: 700; }
  .sound-label { flex: 1; }
  .mute-row {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-block-size: 48px;
    padding-inline: 16px;
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
  }
  .sound-err { margin: 0; color: var(--md-error); font: var(--type-body-s); text-align: center; }
</style>
