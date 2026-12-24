import { readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';

const fontPath = 'public/fonts/estedad-variable-subset.woff2';
const indexHtml = readFileSync('index.html', 'utf8');
const appCss = readFileSync('src/app.css', 'utf8');

describe('Persian type and brand assets', () => {
  it('ships one Estedad woff2 subset of at most 95 KB', () => {
    const size = statSync(fontPath).size;
    expect(size).toBeGreaterThan(1000);
    expect(size).toBeLessThanOrEqual(95 * 1024);
    expect(readFileSync(fontPath).subarray(0, 4).toString('ascii')).toBe('wOF2');
  });

  it('preloads the subset exactly once with crossorigin', () => {
    const references = indexHtml.match(/\/fonts\/estedad-variable-subset\.woff2/g) ?? [];
    expect(references).toHaveLength(1);
    const preload = indexHtml.match(/<link\b[^>]*rel="preload"[^>]*>/)?.[0] ?? '';
    expect(preload).toContain('as="font"');
    expect(preload).toContain('type="font/woff2"');
    expect(preload).toContain('crossorigin');
  });

  it('declares font-display: swap, the fallback stack and metric fallback', () => {
    expect(appCss).toMatch(/@font-face\s*{[^}]*font-family:\s*'Estedad'[^}]*font-display:\s*swap/s);
    expect(appCss).toContain('font-family: Estedad, Vazirmatn, Tahoma, sans-serif');
    expect(appCss).toMatch(/size-adjust:\s*97%/);
  });

  it('generates the expected icon inputs', async () => {
    const expected: Record<string, [number, number, string]> = {
      'public/icons/icon-180.png': [180, 180, 'png'],
      'public/icons/icon-192.png': [192, 192, 'png'],
      'public/icons/icon-512.png': [512, 512, 'png'],
      'public/icons/icon-maskable-512.png': [512, 512, 'png'],
      'public/icons/logo-64.webp': [64, 64, 'webp'],
      'public/icons/logo-128.webp': [128, 128, 'webp'],
      'public/brand/walking-steps.webp': [720, 188, 'webp'],
    };
    for (const [path, [width, height, format]] of Object.entries(expected)) {
      const meta = await sharp(path).metadata();
      expect(meta.width, path).toBe(width);
      expect(meta.height, path).toBe(height);
      expect(meta.format, path).toBe(format);
    }
  });

  it('keeps the inline stroke sprite at roughly 30 original icons', () => {
    const iconSource = readFileSync('src/lib/ui/Icon.svelte', 'utf8');
    const names = iconSource.match(/^ {4}(?:'[a-z-]+'|[a-z]+): \[/gm) ?? [];
    expect(names.length).toBeGreaterThanOrEqual(30);
    expect(iconSource).toContain('<symbol');
    expect(iconSource).toContain('<use href=');
    expect(iconSource).not.toMatch(/lucide|heroicons|fontawesome|material-icons|iconfont/i);
  });
});
