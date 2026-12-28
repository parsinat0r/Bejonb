import { themes, type AccentId, type Scheme } from '../theme/tokens';
import type { StudyStoryStyle } from './story-data';

export interface StoryCardPalette {
  bgTop: string;
  bgBottom: string;
  cardSurface: string;
  cardBorder: string;
  motif: string;
  glowPrimary: string;
  glowSecondary: string;
  inkPrimary: string;
  inkSecondary: string;
  accentPrimary: string;
  accentSecondary: string;
  accentTertiary: string;
  ringTrack: string;
  pillBg: string;
  pillInk: string;
  tileBg: string;
}

export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function role(tokens: Record<string, string>, key: string): string {
  return tokens[key] ?? '#000000';
}

/**
 * Mirrors Android resolvePreviewColors so SOFT_PASTEL stays light and
 * QUIET_NIGHT stays dark regardless of the ambient UI scheme.
 */
export function resolveStoryPalette(
  style: StudyStoryStyle,
  preset: AccentId = 'bejonb',
  scheme: Scheme = 'light',
): StoryCardPalette {
  const entry = themes.presets[preset] ?? themes.presets.bejonb;
  const light = entry.light;
  const dark = entry.dark;
  const current = scheme === 'dark' ? dark : light;

  if (style === 'SOFT_PASTEL') {
    return {
      bgTop: role(light, 'primaryContainer'),
      bgBottom: role(light, 'secondaryContainer'),
      cardSurface: withAlpha(role(light, 'surface'), 242 / 255),
      cardBorder: withAlpha(role(light, 'outlineVariant'), 0.55),
      motif: withAlpha(role(light, 'primary'), 0.09),
      glowPrimary: withAlpha(role(light, 'primary'), 0.22),
      glowSecondary: withAlpha(role(light, 'tertiary'), 0.2),
      inkPrimary: role(light, 'onSurface'),
      inkSecondary: role(light, 'onSurfaceVariant'),
      accentPrimary: role(light, 'primary'),
      accentSecondary: role(light, 'secondary'),
      accentTertiary: role(light, 'tertiary'),
      ringTrack: withAlpha(role(light, 'surfaceContainerHighest'), 0.85),
      pillBg: role(light, 'primaryContainer'),
      pillInk: role(light, 'onPrimaryContainer'),
      tileBg: withAlpha(role(light, 'onSurface'), 15 / 255),
    };
  }

  if (style === 'EDITORIAL_TINT') {
    return {
      bgTop: role(current, 'primary'),
      bgBottom: role(current, 'tertiary'),
      cardSurface: withAlpha(role(current, 'primaryContainer'), 242 / 255),
      cardBorder: withAlpha(role(current, 'primary'), 0.28),
      motif: withAlpha(role(current, 'onPrimaryContainer'), 0.09),
      glowPrimary: withAlpha(role(current, 'surface'), 0.22),
      glowSecondary: withAlpha(role(current, 'secondaryContainer'), 0.28),
      inkPrimary: role(current, 'onPrimaryContainer'),
      inkSecondary: withAlpha(role(current, 'onPrimaryContainer'), 0.78),
      accentPrimary: role(current, 'primary'),
      accentSecondary: role(current, 'secondary'),
      accentTertiary: role(current, 'tertiary'),
      ringTrack: withAlpha(role(current, 'onPrimaryContainer'), 0.14),
      pillBg: withAlpha(role(current, 'surface'), 0.86),
      pillInk: role(current, 'primary'),
      tileBg: withAlpha(role(current, 'onPrimaryContainer'), 15 / 255),
    };
  }

  return {
    bgTop: role(dark, 'surfaceContainerHighest'),
    bgBottom: role(dark, 'background'),
    cardSurface: withAlpha(role(dark, 'surfaceContainerLow'), 242 / 255),
    cardBorder: withAlpha(role(dark, 'outlineVariant'), 0.35),
    motif: withAlpha(role(dark, 'primary'), 0.09),
    glowPrimary: withAlpha(role(dark, 'primaryContainer'), 0.35),
    glowSecondary: withAlpha(role(dark, 'secondaryContainer'), 0.28),
    inkPrimary: role(dark, 'onSurface'),
    inkSecondary: role(dark, 'onSurfaceVariant'),
    accentPrimary: role(dark, 'primary'),
    accentSecondary: role(dark, 'secondary'),
    accentTertiary: role(dark, 'tertiary'),
    ringTrack: role(dark, 'surfaceContainerHighest'),
    pillBg: role(dark, 'primaryContainer'),
    pillInk: role(dark, 'onPrimaryContainer'),
    tileBg: withAlpha(role(dark, 'onSurface'), 15 / 255),
  };
}
