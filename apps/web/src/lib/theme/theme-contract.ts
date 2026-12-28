export const accentIds = [
  'bejonb',
  'lavender',
  'warm_paper',
  'iris',
  'teal',
  'ocean',
  'rose',
  'amber',
] as const;

export type AccentId = (typeof accentIds)[number];
export type Scheme = 'light' | 'dark';

export interface ThemeContract {
  presets: Record<AccentId, Record<Scheme, Record<string, string>>>;
}
