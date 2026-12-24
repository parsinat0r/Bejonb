<script module lang="ts">
  export const iconPaths = {
    today: [
      'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
      'M4 10h16',
      'M8 3v4',
      'M16 3v4',
      'M12 14h.01',
    ],
    calendar: [
      'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
      'M4 10h16',
      'M8 3v4',
      'M16 3v4',
      'M8 14h3',
      'M13 14h3',
      'M8 17h3',
    ],
    plan: ['M8 6h12', 'M8 12h12', 'M8 18h12', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
    analytics: ['M4 20V4', 'M4 20h16', 'M8 16v-5', 'M12 16V7', 'M16 16v-8', 'M20 16v-3'],
    plus: ['M12 5v14', 'M5 12h14'],
    clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', 'M12 7v5l3 2'],
    timer: [
      'M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16',
      'M12 10v4l2.5 1.5',
      'M9 2h6',
      'M12 2v4',
      'M18 5l1.5 1.5',
    ],
    play: ['M8 5l11 7-11 7z'],
    pause: ['M8 5v14', 'M16 5v14'],
    stop: ['M6 6h12v12H6z'],
    check: ['M5 12.5l4.5 4.5L19 7'],
    close: ['M6 6l12 12', 'M18 6L6 18'],
    'chevron-right': ['M9 6l6 6-6 6'],
    'chevron-left': ['M15 6l-6 6 6 6'],
    settings: [
      'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
      'M12 2v3',
      'M12 19v3',
      'M4.9 4.9l2.1 2.1',
      'M17 17l2.1 2.1',
      'M2 12h3',
      'M19 12h3',
      'M4.9 19.1L7 17',
      'M17 7l2.1-2.1',
    ],
    edit: [
      'M4 20l4.5-1 10-10-3.5-3.5-10 10z',
      'M13.5 7l3.5 3.5',
      'M15 5.5l2-2a1.4 1.4 0 0 1 2 0l1.5 1.5a1.4 1.4 0 0 1 0 2l-2 2',
    ],
    trash: ['M5 7h14', 'M9 7V4h6v3', 'M7 7l1 13h8l1-13', 'M10 11v6', 'M14 11v6'],
    bell: ['M6 17h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v4.5z', 'M10 20a2 2 0 0 0 4 0', 'M12 3v2'],
    flag: ['M5 21V4', 'M5 4h12l-2 4 2 4H5'],
    book: [
      'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z',
      'M19 19H6a2 2 0 0 0-2 2',
      'M8 7h7',
      'M8 11h7',
    ],
    target: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8', 'M12 12h.01'],
    review: ['M4 12a8 8 0 0 1 14-5', 'M18 3v4h-4', 'M20 12a8 8 0 0 1-14 5', 'M6 21v-4h4'],
    image: [
      'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
      'M8.5 9.5h.01',
      'M4 17l5-5 4 4 3-3 4 4',
    ],
    share: ['M12 3v12', 'M8 7l4-4 4 4', 'M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6'],
    download: ['M12 4v12', 'M8 12l4 4 4-4', 'M5 19h14'],
    sparkles: [
      'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
      'M18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z',
      'M5 16l.5 1.5L7 18l-1.5.5L5 20l-.5-1.5L3 18l1.5-.5z',
    ],
    info: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', 'M12 11v6', 'M12 7h.01'],
    search: ['M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13', 'M15.5 15.5L21 21'],
    more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
    drag: ['M8 6h.01', 'M16 6h.01', 'M8 12h.01', 'M16 12h.01', 'M8 18h.01', 'M16 18h.01'],
    moon: ['M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z'],
    sun: [
      'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
      'M12 2v2',
      'M12 20v2',
      'M4.9 4.9l1.4 1.4',
      'M17.7 17.7l1.4 1.4',
      'M2 12h2',
      'M20 12h2',
      'M4.9 19.1l1.4-1.4',
      'M17.7 6.3l1.4-1.4',
    ],
  } as const;

  export type IconName = keyof typeof iconPaths;
  export const iconNames = Object.keys(iconPaths) as IconName[];
</script>

<script lang="ts">
  interface Props {
    name: IconName | 'sprite';
    size?: number;
    label?: string;
    class?: string;
  }

  let { name, size = 24, label, class: className = '' }: Props = $props();
</script>

{#if name === 'sprite'}
  <svg class="icon-sprite" width="0" height="0" aria-hidden="true" focusable="false">
    {#each iconNames as icon}
      <symbol id={`i-${icon}`} viewBox="0 0 24 24">
        <path d={iconPaths[icon].join(' ')} />
      </symbol>
    {/each}
  </svg>
{:else}
  <svg
    class={`icon ${className}`.trim()}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    role={label ? 'img' : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : 'true'}
    focusable="false"
  >
    <use href={`#i-${name}`} />
  </svg>
{/if}
