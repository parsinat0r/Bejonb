import type { IconName } from '../ui/Icon.svelte';

export const subjectColors = [
  ['اسطوخودوس', '--md-primary'], ['سبز مریم‌گلی', '--md-secondary'],
  ['هلویی گرم', '--md-tertiary'], ['مرجانی', '--md-error'], ['خنثی', '--md-outline'],
] as const;

export const subjectIcons = [
  ['book', 'کتاب', 'book'], ['science', 'علوم', 'sparkles'], ['biotech', 'زیست', 'target'],
  ['math', 'ریاضی', 'analytics'], ['code', 'برنامه‌نویسی', 'plan'], ['language', 'زبان', 'review'],
  ['psychology', 'روان‌شناسی', 'info'], ['art', 'هنر', 'edit'], ['general', 'عمومی', 'book'],
] as const satisfies readonly (readonly [string, string, IconName])[];
