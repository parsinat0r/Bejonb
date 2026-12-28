import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { accentIds, applyTheme, themes, presetLabels } from '../../src/lib/theme/tokens';

function fakeRoot() {
  const properties = new Map<string, string>();
  const dataset: Record<string, string | undefined> = {};
  return {
    dataset,
    properties,
    style: {
      setProperty: (name: string, value: string) => properties.set(name, value),
      removeProperty: (name: string) => properties.delete(name),
    },
  };
}

describe('theme tokens', () => {
  it('exposes the Android accent order and all eight presets', () => {
    expect([...accentIds]).toEqual([
      'bejonb',
      'lavender',
      'warm_paper',
      'iris',
      'teal',
      'ocean',
      'rose',
      'amber',
    ]);
    expect(Object.keys(themes.presets)).toEqual([...accentIds]);
    expect(presetLabels.bejonb).toBe('بجنب');
    expect(presetLabels.warm_paper).toBe('کاغذ گرم');
  });

  it('applies accent and scheme as data attributes', () => {
    const root = fakeRoot();
    applyTheme(root as unknown as HTMLElement, { accent: 'rose', scheme: 'light' });
    expect(root.dataset.accent).toBe('rose');
    expect(root.dataset.theme).toBe('light');
    expect(root.properties.size).toBe(0);
  });

  it('overrides only dark surface roles for dark + OLED', () => {
    const root = fakeRoot();
    applyTheme(root as unknown as HTMLElement, { accent: 'bejonb', scheme: 'dark', oledBlack: true });
    expect(root.properties.get('--md-background')).toBe('#000');
    expect(root.properties.get('--md-surface')).toBe('#000');
    expect(root.properties.get('--md-surface-container-lowest')).toBe('#000');
    expect(root.properties.get('--md-surface-container-low')).toBe('#0b0b0b');
    expect(root.properties.get('--md-surface-container')).toBe('#0f0f0f');
    expect(root.properties.get('--md-surface-container-high')).toBe('#161616');
    expect(root.properties.get('--md-surface-container-highest')).toBe('#1e1e1e');
    expect(root.properties.has('--md-primary')).toBe(false);
    expect(root.properties.has('--md-outline')).toBe(false);
  });

  it('does not apply OLED overrides in light mode or when OLED is off', () => {
    const root = fakeRoot();
    applyTheme(root as unknown as HTMLElement, { accent: 'bejonb', scheme: 'dark', oledBlack: false });
    expect(root.properties.size).toBe(0);
    applyTheme(root as unknown as HTMLElement, { accent: 'bejonb', scheme: 'light', oledBlack: true });
    expect(root.properties.size).toBe(0);
    applyTheme(root as unknown as HTMLElement, { accent: 'bejonb', scheme: 'dark', oledBlack: true });
    applyTheme(root as unknown as HTMLElement, { accent: 'bejonb', scheme: 'dark', oledBlack: false });
    expect(root.properties.size).toBe(0);
  });

  it('defines semantic error roles in app.css (W15)', () => {
    const css = readFileSync(new URL('../../src/app.css', import.meta.url), 'utf8');
    expect(css).toContain('--md-error: var(--md-tertiary);');
    expect(css).toContain('--md-error-container: var(--md-tertiary-container);');
    expect(css).toContain('--md-on-error-container: var(--md-on-tertiary-container);');
  });
});
