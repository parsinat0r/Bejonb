import type { IconName } from '../ui/Icon.svelte';

export const subjectColors = [
  ['اسطوخودوس', '--md-primary'], ['سبز مریم‌گلی', '--md-secondary'],
  ['هلویی گرم', '--md-tertiary'], ['مرجانی', '--md-error'], ['خنثی', '--md-outline'],
] as const;

export const subjectIcons = [
  ['book', 'کتاب', 'book'], ['science', 'علوم', 'science'], ['biotech', 'زیست', 'biotech'],
  ['math', 'ریاضی', 'calculate'], ['code', 'برنامه‌نویسی', 'code'], ['language', 'زبان', 'language'],
  ['psychology', 'روان‌شناسی', 'psychology'], ['art', 'هنر', 'draw'], ['general', 'عمومی', 'workspaces'],
] as const satisfies readonly (readonly [string, string, IconName])[];
