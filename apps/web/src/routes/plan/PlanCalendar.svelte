<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import PlanList from './PlanList.svelte';

  let { groups, row, onadd, oncap }: Omit<ComponentProps<typeof PlanList>, 'inbox'> = $props();
</script>

<section aria-label="تقویم برنامه">
  <PlanList {groups} {row} {onadd} {oncap} />
</section>
