<script module lang="ts">
  export { planView } from '../lib/state/plan-view.svelte';
</script>

<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import Plan from './plan/Plan.svelte';

  let props: ComponentProps<typeof Plan> = $props();
</script>

<Plan {...props} />
