import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { extractTheme } from '../../scripts/extract-theme.mjs';

const source = readFileSync('design/upstream/Theme.kt', 'utf8');
const result = extractTheme(source);

const accentIds = ['bejonb', 'lavender', 'warm_paper', 'iris', 'teal', 'ocean', 'rose', 'amber'];
const requiredRoles = [
  'primary',
  'onPrimary',
  'primaryContainer',
  'onPrimaryContainer',
  'secondary',
  'onSecondary',
  'secondaryContainer',
  'onSecondaryContainer',
  'tertiary',
  'onTertiary',
  'tertiaryContainer',
  'onTertiaryContainer',
  'background',
  'onBackground',
  'surface',
  'onSurface',
  'surfaceVariant',
  'onSurfaceVariant',
  'surfaceContainerLow',
  'surfaceContainer',
  'surfaceContainerHigh',
  'surfaceContainerHighest',
  'outline',
  'outlineVariant',
];

describe('theme parity with Android Theme.kt', () => {
  it('reads the eight accent ids in Android preset order', () => {
    expect(result.accentIds).toEqual(accentIds);
    expect(Object.keys(result.presets)).toEqual(accentIds);
  });

  it('extracts exactly the 24 required colour roles for every preset and scheme', () => {
    for (const id of accentIds) {
      const preset = result.presets[id];
      expect(preset, id).toBeDefined();
      for (const scheme of ['light', 'dark'] as const) {
        expect(Object.keys(preset![scheme]).sort(), `${id}.${scheme}`).toEqual([...requiredRoles].sort());
        for (const value of Object.values(preset![scheme])) {
          expect(value).toMatch(/^#[0-9a-f]{6}$/);
        }
      }
    }
  });

  it('matches the pinned Android colour anchors', () => {
    expect(result.presets.bejonb!.light.primary).toBe('#243150');
    expect(result.presets.bejonb!.dark.background).toBe('#0f121a');
    expect(result.presets.bejonb!.dark.secondaryContainer).toBe('#692234');
    expect(result.presets.rose!.dark.primary).toBe('#ffb0c8');
    expect(result.presets.bejonb!.light.background).toBe('#fbf8f7');
    expect(result.presets.bejonb!.light.secondary).toBe('#c4455e');
    expect(result.presets.bejonb!.light.tertiary).toBe('#b53029');
  });

  it('keeps explicit surfaceContainerLowest for bejonb and records aliases for palettes that omit it', () => {
    expect(result.presets.bejonb!.light.surfaceContainerLowest).toBeUndefined();
    expect(result.surfaceContainerLowest['bejonb.light']).toBe('#ffffff');
    expect(result.surfaceContainerLowest['bejonb.dark']).toBe('#0a0c12');
    expect(result.surfaceContainerLowest['lavender.light']).toBeUndefined();
    expect(result.surfaceContainerLowestAliases).toContain('lavender.light');
    expect(result.surfaceContainerLowestAliases).toContain('warm_paper.dark');
    expect(result.surfaceContainerLowestAliases).not.toContain('bejonb.light');
    expect(result.surfaceContainerLowestAliases).toHaveLength(14);
  });

  it('carries the Android labels and swatches for every preset', () => {
    expect(result.presets.bejonb!.label).toBe('بجنب');
    expect(result.presets.warm_paper!.label).toBe('کاغذ گرم');
    expect(result.presets.bejonb!.swatchLight).toBe('#243150');
    expect(result.presets.bejonb!.swatchDark).toBe('#f48fa0');
    expect(result.presets.lavender!.swatchLight).toBe('#6750a4');
    expect(result.presets.rose!.swatchDark).toBe('#ffb0c8');
  });

  it('throws when a preset names an unknown palette instead of inventing colours', () => {
    const broken = source.replace(
      'BejonbAccentPreset("bejonb", "بجنب", Color(0xFF243150), Color(0xFFF48FA0), BejonbBrandLightColors, BejonbBrandDarkColors)',
      'BejonbAccentPreset("bejonb", "بجنب", Color(0xFF243150), Color(0xFFF48FA0), MissingLightColors, BejonbBrandDarkColors)',
    );
    expect(broken).not.toBe(source);
    expect(() => extractTheme(broken)).toThrow(/MissingLightColors/);
  });

  it('throws when a palette omits one of the required roles', () => {
    const broken = source.replace(
      /(private val BejonbBrandLightColors = lightColorScheme\([\s\S]*?)\n\s*primary = Color\(0xFF243150\),/,
      '$1',
    );
    expect(broken).not.toBe(source);
    expect(() => extractTheme(broken)).toThrow(/BejonbBrandLightColors.*primary/);
  });
});
