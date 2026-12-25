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

export { applyTheme, type ThemeSelection } from './apply-theme';
