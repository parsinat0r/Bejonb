<script lang="ts">
  import Analytics from './analytics/Analytics.svelte';
  let { onstory }: { onstory: (date: string, trigger: HTMLElement, weekEnd: string) => void } = $props();
</script>

<Analytics {onstory} />
