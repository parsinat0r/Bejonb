<script lang="ts">
  import { getAttachment } from '../services/attachments';

  let { name, alt }: { name: string | null; alt: string } = $props();
  let url = $state<string | null>(null);
  let missing = $state(false);

  $effect(() => {
    const target = name;
    let active = true;
    let objectUrl: string | null = null;
    url = null;
    missing = false;

    if (target) {
      void getAttachment(target)
        .then((blob) => {
          if (!active) return;
          if (!blob) {
            missing = true;
            return;
          }
          objectUrl = URL.createObjectURL(blob);
          url = objectUrl;
        })
        .catch(() => {
          if (active) missing = true;
        });
    }

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  });
</script>

{#if name && url}
  <img class="review-photo" src={url} {alt} />
{:else if name && missing}
  <p class="photo-missing" role="status">عکس در این دستگاه نیست</p>
{/if}

<style>
  .review-photo {
    display: block;
    max-inline-size: 100%;
    max-block-size: 14rem;
    object-fit: contain;
    border-radius: var(--radius-control);
    margin-inline: auto;
  }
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
