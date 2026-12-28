import { expect, test } from '@playwright/test';

const ACCENTS = ['bejonb', 'lavender', 'warm_paper', 'iris', 'teal', 'ocean', 'rose', 'amber'] as const;

function parseHex(color: string): [number, number, number] {
  const m = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (!m) throw new Error(`Expected rgb() color, got ${color}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function luminance([r, g, b]: [number, number, number]): number {
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

function contrast(a: string, b: string): number {
  const la = luminance(parseHex(a));
  const lb = luminance(parseHex(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('resolves semantic error roles with >= 4.5:1 container contrast across all 8 presets x light/dark (W15)', async ({ page }) => {
  await page.goto('/today');

  for (const accent of ACCENTS) {
    for (const scheme of ['light', 'dark'] as const) {
      const colors = await page.evaluate(({ accent, scheme }) => {
        const root = document.documentElement;
        root.dataset.accent = accent;
        root.dataset.theme = scheme;
        const probe = document.createElement('span');
        probe.style.color = 'var(--md-on-error-container)';
        probe.style.backgroundColor = 'var(--md-error-container)';
        probe.style.borderColor = 'var(--md-error)';
        document.body.appendChild(probe);
        const cs = getComputedStyle(probe);
        const result = {
          fg: cs.color,
          bg: cs.backgroundColor,
          err: cs.borderColor,
        };
        probe.remove();
        return result;
      }, { accent, scheme });

      expect(colors.err, `${accent}/${scheme} --md-error`).toMatch(/^rgb\(/);
      expect(contrast(colors.fg, colors.bg), `${accent}/${scheme} error container contrast`).toBeGreaterThanOrEqual(4.5);
    }
  }
});
