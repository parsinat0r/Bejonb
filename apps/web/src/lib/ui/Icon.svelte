<script module lang="ts">
  export const iconAliases = {
    today: 'Today',
    calendar: 'CalendarMonth',
    plan: 'ViewAgenda',
    analytics: 'Analytics',
    plus: 'Add',
    settings: 'Settings',
    clock: 'AccessTime',
    timer: 'Timer',
    play: 'PlayArrow',
    pause: 'Pause',
    stop: 'Stop',
    check: 'Check',
    close: 'Close',
    'chevron-right': 'KeyboardArrowRight',
    'chevron-left': 'KeyboardArrowLeft',
    edit: 'Edit',
    trash: 'DeleteOutline',
    bell: 'Notifications',
    flag: 'Flag',
    book: 'AutoStories',
    science: 'Science',
    biotech: 'Biotech',
    calculate: 'Calculate',
    code: 'Code',
    language: 'Language',
    psychology: 'Psychology',
    draw: 'Draw',
    workspaces: 'Workspaces',
    target: 'TrackChanges',
    review: 'Style',
    image: 'Image',
    share: 'Share',
    download: 'Download',
    sparkles: 'AutoAwesome',
    info: 'Info',
    search: 'Search',
    more: 'MoreHoriz',
    drag: 'DragIndicator',
    moon: 'DarkMode',
    sun: 'LightMode',
    shield: 'Shield',
    'event-available': 'EventAvailable',
    'check-circle': 'CheckCircle',
    'radio-unchecked': 'RadioButtonUnchecked',
    repeat: 'Repeat',
    tune: 'Tune',
    'expand-more': 'ExpandMore',
    'expand-less': 'ExpandLess',
    'calendar-today': 'CalendarToday',
    schedule: 'Schedule',
    'folder-open': 'FolderOpen',
    'arrow-upward': 'ArrowUpward',
    'arrow-back': 'ArrowBack',
    copy: 'ContentCopy',
    kanban: 'ViewKanban',
    inbox: 'Inbox',
    warning: 'WarningAmber',
    delete: 'Delete',
    remove: 'Remove',
    'skip-next': 'SkipNext',
    'volume-off': 'VolumeOff',
    'volume-up': 'VolumeUp',
    'water-drop': 'WaterDrop',
    air: 'Air',
    'graphic-eq': 'GraphicEq',
    flip: 'Flip',
    'add-photo': 'AddAPhoto',
    'calendar-view-month': 'CalendarViewMonth',
    fire: 'LocalFireDepartment',
    palette: 'Palette',
    'brightness-medium': 'BrightnessMedium',
    animation: 'Animation',
    'notifications-active': 'NotificationsActive',
    'swap-horiz': 'SwapHoriz',
    'upload-file': 'UploadFile',
    'system-update': 'SystemUpdate',
    'menu-book': 'MenuBook',
    history: 'History',
  } as const;

  const autoMirrored = new Set<string>(['ArrowBack', 'VolumeUp', 'VolumeOff', 'MenuBook']);

  export type IconName = keyof typeof iconAliases;
</script>

<script lang="ts">
  interface Props {
    name: IconName;
    size?: number;
    label?: string;
    class?: string;
  }

  let { name, size = 24, label, class: className = '' }: Props = $props();
  const symbol = $derived(iconAliases[name]);
  const mirror = $derived(autoMirrored.has(symbol));
</script>

<svg
  class={`icon ${mirror ? 'rtl-mirror ' : ''}${className}`.trim()}
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="currentColor"
  stroke="none"
  role={label ? 'img' : undefined}
  aria-label={label}
  aria-hidden={label ? undefined : 'true'}
  focusable="false"
>
  <use href={`#i-${symbol}`} />
</svg>
