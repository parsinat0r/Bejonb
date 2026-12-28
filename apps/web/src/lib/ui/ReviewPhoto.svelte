<script lang="ts">
  import { getAttachment } from '../services/attachments';

  let { name, alt }: { name: string | null; alt: string } = $props();
  let url = $state<string | null>(null);
  let missing = $state(false);
  let loading = $state(false);
  let expanded = $state(false);

  $effect(() => {
    const target = name;
    let active = true;
    let objectUrl: string | null = null;
    url = null;
    missing = false;
    expanded = false;
    loading = Boolean(target);

    if (target) {
      void getAttachment(target)
        .then((blob) => {
          if (!active) return;
          loading = false;
          if (!blob) {
            missing = true;
            return;
          }
          objectUrl = URL.createObjectURL(blob);
          url = objectUrl;
        })
        .catch(() => {
          if (active) {
            loading = false;
            missing = true;
          }
        });
    }

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  });
</script>

{#if name && url}
  <button type="button" class="photo-trigger" aria-label={`نمایش بزرگ: ${alt}`} onclick={() => { expanded = true; }}>
    <img class="review-photo" src={url} {alt} />
  </button>
  {#if expanded}
    <div class="photo-lightbox" role="dialog" aria-modal="true" aria-label={alt}>
      <button type="button" class="shell-action lightbox-close" onclick={() => { expanded = false; }}>بستن</button>
      <img class="lightbox-img" src={url} {alt} />
    </div>
  {/if}
{:else if name && loading}
  <p class="photo-missing" role="status">در حال بارگذاری عکس…</p>
{:else if name && missing}
  <p class="photo-missing" role="status">عکس در این دستگاه نیست</p>
{/if}

<style>
  .photo-trigger { display: block; inline-size: 100%; padding: 0; border: 0; background: transparent; cursor: pointer; }
  .review-photo {
    display: block;
    max-inline-size: 100%;
    max-block-size: 240px;
    object-fit: contain;
    border-radius: var(--radius-control);
    margin-inline: auto;
  }
  .photo-lightbox {
    position: fixed;
    z-index: 20;
    inset: 0;
    display: grid;
    grid-template-rows: auto 1fr;
    gap: var(--space-3);
    padding: max(var(--space-4), env(safe-area-inset-top)) var(--space-4) max(var(--space-4), env(safe-area-inset-bottom));
    background: var(--md-background);
  }
  .lightbox-close { justify-self: start; }
  .lightbox-img { max-inline-size: 100%; max-block-size: 100%; object-fit: contain; margin: auto; border-radius: var(--radius-control); }
  .photo-missing {
    margin: 0;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-control);
    background: var(--md-surface-container);
    color: var(--md-on-surface-variant);
    font-size: 0.85rem;
    text-align: center;
  }
</style>
