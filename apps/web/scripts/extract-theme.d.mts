export type Scheme = 'light' | 'dark';

export interface ExtractedPreset {
  label: string;
  swatchLight: string;
  swatchDark: string;
  light: Record<string, string>;
  dark: Record<string, string>;
}

export interface ExtractedTheme {
  accentIds: string[];
  presets: Record<string, ExtractedPreset>;
  surfaceContainerLowestAliases: string[];
  surfaceContainerLowest: Record<string, string>;
}

export function extractTheme(source: string): ExtractedTheme;
