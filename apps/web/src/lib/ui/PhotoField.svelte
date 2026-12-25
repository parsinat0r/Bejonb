<script lang="ts">
  import { normalizeReviewImage, putAttachment } from '../services/attachments';
  import Icon from './Icon.svelte';
  import ReviewPhoto from './ReviewPhoto.svelte';

  let { name, alt, onpick, onremove }: {
    name: string | null;
    alt: string;
    onpick: (newName: string) => void;
    onremove: () => void;
  } = $props();

  let inputEl: HTMLInputElement;
  let busy = $state(false);
  let error = $state('');

  async function handleFile(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || busy) return;
    busy = true;
    error = '';
    try {
      const normalized = await normalizeReviewImage({ file });
      await putAttachment(normalized.name, normalized.blob);
      onpick(normalized.name);
    } catch (err) {
      error = err instanceof Error ? err.message : 'ذخیره تصویر انجام نشد.';
    } finally {
      busy = false;
    }
  }
</script>

<div class="photo-field">
  <input class="sr-file" type="file" accept="image/*" capture="environment" bind:this={inputEl} onchange={handleFile} />
  <div class="photo-actions">
    <button type="button" class="photo-btn" disabled={busy} onclick={() => inputEl.click()}>
      <Icon name="add-photo" size={16} />
      {name ? 'تغییر عکس' : 'افزودن عکس'}
    </button>
    {#if name}
      <button type="button" class="photo-btn danger" disabled={busy} onclick={onremove}>حذف عکس</button>
    {/if}
  </div>
  {#if error}<p class="photo-err" role="alert">{error}</p>{/if}
  <ReviewPhoto {name} {alt} />
</div>

<style>
  .photo-field { display: grid; gap: var(--space-2); }
  .sr-file { position: absolute; inline-size: 1px; block-size: 1px; opacity: 0; pointer-events: none; }
  .photo-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .photo-btn { display: inline-flex; align-items: center; gap: 6px; min-block-size: var(--target-min); padding-inline: var(--space-3); border-radius: 999px; border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); font: inherit; font-size: 0.85rem; }
  .photo-btn.danger { color: var(--md-error); }
  .photo-err { margin: 0; color: var(--md-error); font-size: 0.85rem; }
</style>
