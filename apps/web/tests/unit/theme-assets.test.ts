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
      'public/icons/logo-mono-128.webp': [128, 128, 'webp'],
      'public/brand/walking-steps.webp': [720, 188, 'webp'],
    };
    for (const [path, [width, height, format]] of Object.entries(expected)) {
      const meta = await sharp(path).metadata();
      expect(meta.width, path).toBe(width);
      expect(meta.height, path).toBe(height);
      expect(meta.format, path).toBe(format);
    }
  });

  it('keeps the walking-steps mask within its alpha quantization bound', async () => {
    const alpha = (path: string) => sharp(path).ensureAlpha().extractChannel(3).raw().toBuffer();
    const [original, optimized] = await Promise.all([
      alpha('docs/brand/img_walking_steps.png'),
      alpha('public/brand/walking-steps.webp'),
    ]);
    expect(optimized.length).toBe(original.length);
    expect(optimized.reduce((largest, value, i) => Math.max(largest, Math.abs(value - original[i]!)), 0)).toBeLessThanOrEqual(8);
  });

  it('inlines all 79 pinned Compose Rounded symbols in index.html with exact paths and no JS sprite dictionary', () => {
    const iconSource = readFileSync('src/lib/ui/Icon.svelte', 'utf8');
    const appSource = readFileSync('src/App.svelte', 'utf8');
    const subjectSource = readFileSync('src/lib/theme/subject-tokens.ts', 'utf8');
    const pathLines = readFileSync('design/upstream/rounded-paths.txt', 'utf8')
      .trim()
      .split(/\r?\n/)
      .filter(Boolean);

    expect(pathLines.length).toBe(79);
    expect(indexHtml).toContain('<!-- bejonb-icon-sprite:start -->');
    expect(indexHtml).toContain('<!-- bejonb-icon-sprite:end -->');
    expect(indexHtml).toContain('<symbol');
    expect(iconSource).toContain('<use href=');
    expect(iconSource).not.toContain('export const iconPaths');
    expect(iconSource).not.toContain('stroke-width');
    expect(appSource).not.toContain('<Icon name="sprite"');
    expect(iconSource).not.toMatch(/lucide|heroicons|fontawesome|material-icons|iconfont/i);

    const symbolIds = new Set<string>();
    for (const m of indexHtml.matchAll(/<symbol\s+id="([^"]+)"\s+viewBox="0 0 24 24">([\s\S]*?)<\/symbol>/g)) {
      const id = m[1]!;
      expect(symbolIds.has(id), `duplicate symbol id ${id}`).toBe(false);
      symbolIds.add(id);
    }
    expect(symbolIds.size).toBe(79);

    for (const line of pathLines) {
      const [name, raw] = line.split('  ');
      expect(name, line).toBeTruthy();
      expect(raw, line).toBeTruthy();
      const id = `i-${name}`;
      expect(symbolIds.has(id), `missing symbol ${id}`).toBe(true);
      const segments = raw!.split(' | ').map((s) => s.trim());
      for (const seg of segments) {
        expect(indexHtml, `missing path for ${name}`).toContain(`<path d="${seg}" />`);
      }
    }

    expect(subjectSource).toContain("'science', 'علوم', 'science'");
    expect(subjectSource).toContain("'code', 'برنامه‌نویسی', 'code'");
    expect(subjectSource).toContain("'math', 'ریاضی', 'calculate'");
    expect(subjectSource).toContain("'general', 'عمومی', 'workspaces'");
  });
});
