import generated from './tokens.generated.json';
import { accentIds, type AccentId, type Scheme, type ThemeContract } from './theme-contract';

export { accentIds };
export type { AccentId, Scheme, ThemeContract };

/**
 * Generated from design/upstream/Theme.kt by scripts/extract-theme.mjs.
 * Never hand-edit tokens.generated.json or tokens.generated.css.
 */
export const themes = {
  presets: generated.presets,
} as unknown as ThemeContract;

export const presetLabels = Object.fromEntries(
  accentIds.map((id) => [id, generated.presets[id]?.label ?? id]),
) as Record<AccentId, string>;

export const presetSwatches = Object.fromEntries(
  accentIds.map((id) => [
    id,
    {
      light: generated.presets[id]?.swatchLight ?? '#000000',
      dark: generated.presets[id]?.swatchDark ?? '#000000',
    },
  ]),
) as Record<AccentId, { light: string; dark: string }>;

const OLED_DARK_SURFACES: Record<string, string> = {
  '--md-background': '#000',
  '--md-surface': '#000',
  '--md-surface-container-lowest': '#000',
  '--md-surface-container-low': '#0b0b0b',
  '--md-surface-container': '#0f0f0f',
  '--md-surface-container-high': '#161616',
  '--md-surface-container-highest': '#1e1e1e',
};

export interface ThemeSelection {
  accent: AccentId;
  scheme: Scheme;
  oledBlack?: boolean;
}

/**
 * Applies the accent and resolved scheme as root attributes, then overrides the
 * dark surface roles with Android's oled() values only for dark + OLED.
 * The CSS preset stays the source of truth for every non-OLED colour.
 */
export function applyTheme(root: HTMLElement, selection: ThemeSelection): void {
  root.dataset.accent = selection.accent;
  root.dataset.theme = selection.scheme;
  const useOled = selection.scheme === 'dark' && selection.oledBlack === true;
  for (const [property, value] of Object.entries(OLED_DARK_SURFACES)) {
    if (useOled) {
      root.style.setProperty(property, value);
    } else {
      root.style.removeProperty(property);
    }
  }
}
