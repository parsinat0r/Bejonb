import { expect, test } from '@playwright/test';

test('links the manifest with the approved fields and serves every icon', async ({ page, request }) => {
  await page.goto('/');

  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/icons/icon-180.png',
  );
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
    'content',
    'yes',
  );
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute(
    'content',
    'black-translucent',
  );
  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'light dark');

  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();

  const response = await request.get(href!);
  expect(response.status()).toBe(200);
  const manifest = (await response.json()) as {
    name: string;
    short_name: string;
    lang: string;
    dir: string;
    display: string;
    orientation: string;
    start_url: string;
    scope: string;
    theme_color: string;
    background_color: string;
    icons: Array<{ src: string; sizes: string; type: string; purpose?: string }>;
    shortcuts: Array<{ name: string; url: string }>;
  };

  expect(manifest.name).toBe('Bejonb');
  expect(manifest.short_name).toBe('Bejonb');
  expect(manifest.lang).toBe('fa');
  expect(manifest.dir).toBe('rtl');
  expect(manifest.display).toBe('standalone');
  expect(manifest.orientation).toBe('portrait');
  expect(manifest.start_url).toBe('/today');
  expect(manifest.scope).toBe('/');
  expect(manifest.theme_color).toBe('#0f121a');
  expect(manifest.background_color).toBe('#fbf8f7');
  expect(manifest.shortcuts.map((shortcut) => [shortcut.name, shortcut.url])).toEqual([
    ['امروز', '/today'],
    ['مرور برنامه', '/plan'],
  ]);

  const sizes = manifest.icons.map((icon) => `${icon.sizes}:${icon.purpose ?? 'any'}`);
  expect(sizes).toEqual(
    expect.arrayContaining(['180x180:any', '192x192:any', '512x512:any', '512x512:maskable']),
  );
  for (const icon of manifest.icons) {
    const iconResponse = await request.get(icon.src);
    expect(iconResponse.status(), icon.src).toBe(200);
    expect(iconResponse.headers()['content-type'], icon.src).toContain('image/png');
  }
});

test('registers the root-scoped service worker after the first paint', async ({ page }) => {
  await page.goto('/today');

  const registration = await page.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready;
    return {
      scope: ready.scope,
      scriptURL: ready.active?.scriptURL ?? ready.waiting?.scriptURL ?? '',
    };
  });

  expect(registration.scope).toBe(new URL('/', page.url()).href);
  expect(new URL(registration.scriptURL).pathname).toBe('/sw.js');
});
