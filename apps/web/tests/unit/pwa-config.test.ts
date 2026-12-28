import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pwaManifest } from '../../src/lib/services/manifest';
import tokens from '../../src/lib/theme/tokens.generated.json';

const indexHtml = readFileSync('index.html', 'utf8');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(?:ts|svelte|html)$/.test(entry) ? [path] : [];
  });
}

describe('PWA manifest', () => {
  it('uses the approved Bejonb identity, RTL Persian and standalone portrait display', () => {
    expect(pwaManifest.name).toBe('Bejonb');
    expect(pwaManifest.short_name).toBe('Bejonb');
    expect(pwaManifest.id).toBe('/');
    expect(pwaManifest.description).toMatch(/[\u0600-\u06FF]/);
    expect(pwaManifest.lang).toBe('fa');
    expect(pwaManifest.dir).toBe('rtl');
    expect(pwaManifest.display).toBe('standalone');
    expect(pwaManifest.orientation).toBe('portrait');
    expect(pwaManifest.start_url).toBe('/today');
    expect(pwaManifest.scope).toBe('/');
  });

  it('derives theme and background colours from the generated brand tokens', () => {
    expect(pwaManifest.theme_color).toBe(tokens.presets.bejonb.dark.background);
    expect(pwaManifest.background_color).toBe(tokens.presets.bejonb.light.background);
    expect(pwaManifest.theme_color).toBe('#0f121a');
    expect(pwaManifest.background_color).toBe('#fbf8f7');
  });

  it('registers 180/192/512 and maskable icons that exist on disk', () => {
    const icons = pwaManifest.icons;
    const bySize = new Map(icons.map((icon) => [`${icon.sizes}:${icon.purpose ?? 'any'}`, icon]));
    for (const size of ['180x180', '192x192', '512x512']) {
      const icon = bySize.get(`${size}:any`);
      expect(icon, size).toBeDefined();
      expect(icon!.src).toBe(`/icons/icon-${size.split('x')[0]}.png`);
      expect(icon!.type).toBe('image/png');
    }
    const maskable = bySize.get('512x512:maskable');
    expect(maskable?.src).toBe('/icons/icon-maskable-512.png');
    for (const icon of icons) {
      const file = `public${icon.src}`;
      expect(existsSync(file), file).toBe(true);
      expect(icon.sizes.split('x').map(Number)).toHaveLength(2);
    }
  });

  it('exposes Today and Plan review shortcuts with Persian labels', () => {
    expect(pwaManifest.shortcuts).toHaveLength(2);
    const [today, review] = pwaManifest.shortcuts;
    expect(today?.name).toBe('امروز');
    expect(today?.url).toBe('/today');
    expect(review?.name).toBe('مرور برنامه');
    expect(review?.url).toBe('/plan');
    for (const shortcut of pwaManifest.shortcuts) {
      expect(shortcut.description ?? '').toMatch(/[\u0600-\u06FF]/);
    }
  });
});

describe('iOS head metadata', () => {
  it('declares the standalone web-app metas and apple-touch-icon', () => {
    expect(indexHtml).toMatch(
      /<meta\s+name="apple-mobile-web-app-capable"\s+content="yes"\s*\/?>/,
    );
    expect(indexHtml).toMatch(
      /<meta\s+name="apple-mobile-web-app-status-bar-style"\s+content="black-translucent"\s*\/?>/,
    );
    expect(indexHtml).toMatch(
      /<link\s+rel="apple-touch-icon"[^>]*href="\/icons\/icon-180\.png"[^>]*\/?>/,
    );
    expect(indexHtml).toMatch(/apple-touch-icon[^>]*sizes="180x180"/);
    expect(indexHtml).toMatch(
      /<meta\s+name="viewport"[^>]*content="[^"]*viewport-fit=cover[^"]*"[^>]*\/?>/,
    );
    expect(indexHtml).toMatch(/<meta\s+name="color-scheme"\s+content="light dark"\s*\/?>/);
    expect(indexHtml).toMatch(/<meta\s+name="format-detection"\s+content="telephone=no"\s*\/?>/);
  });

  it('captures beforeinstallprompt only in the application entry point', () => {
    expect(indexHtml).not.toContain('beforeinstallprompt');
    expect(readFileSync('src/main.ts', 'utf8')).toContain('beforeinstallprompt');
    for (const file of sourceFiles('src')) {
      if (file === join('src', 'main.ts')) continue;
      expect(readFileSync(file, 'utf8'), file).not.toContain('beforeinstallprompt');
    }
  });

  it('registers the service worker from the application entry point', () => {
    expect(readFileSync('src/main.ts', 'utf8')).toContain('registerServiceWorker');
  });
});

describe('Cloudflare static hosting files', () => {
  it('rewrites every route to /index.html with a 200 fallback', () => {
    const lines = readFileSync('public/_redirects', 'utf8')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^\/\*\s+\/index\.html\s+200$/);
  });

  it('ships security headers with self-only scripts and no third-party origins', () => {
    const headers = readFileSync('public/_headers', 'utf8');
    expect(headers).toMatch(/^\/\*$/m);
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('X-Frame-Options: DENY');
    expect(headers).toContain('Referrer-Policy: no-referrer');
    expect(headers).toMatch(/Strict-Transport-Security: max-age=31536000/);
    expect(headers).toMatch(/Content-Security-Policy: [^\n]*script-src 'self'/);
    expect(headers).not.toMatch(/script-src[^;\n]*(?:https?:|\*|unsafe-inline|unsafe-eval)/);
    expect(headers).not.toMatch(/script-src[^;\n]*\/\//);
    expect(headers).toMatch(/\/sw\.js\s*\n\s*Cache-Control: no-cache/);
  });
});
