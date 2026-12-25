<script module lang="ts">
  export { calendarView } from '../lib/state/calendar-view.svelte';
</script>

<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import Calendar from './calendar/Calendar.svelte';

  let props: ComponentProps<typeof Calendar> = $props();
</script>

<Calendar {...props} />
