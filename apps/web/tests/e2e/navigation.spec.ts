import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { emptyBackup, firstRunPreferences } from '../../src/lib/domain/model';

test('normalizes the entry and offers four RTL tabs plus the separate FAB', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/today$/);
  const dock = page.getByRole('navigation', { name: 'ناوبری اصلی' });
  const links = dock.getByRole('link');
  await expect(links).toHaveText(['امروز', 'تقویم', 'برنامه‌ریز', 'آمار']);
  await expect(links.first()).toHaveAttribute('aria-current', 'page');
  const positions = await links.evaluateAll((elements) => elements.map((element) => {
    const { left, width, height } = element.getBoundingClientRect();
    return { left, width, height };
  }));
  expect(positions.map(({ left }) => left)).toEqual(positions.map(({ left }) => left).sort((a, b) => b - a));
  for (const { width, height } of positions) {
    expect(width).toBeGreaterThanOrEqual(48);
    expect(height).toBeGreaterThanOrEqual(48);
  }
  const fab = await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه' }).boundingBox();
  expect(fab!.x).toBeGreaterThan(positions[0]!.left);
  expect(fab!.width).toBeGreaterThanOrEqual(48);
  await page.screenshot({ path: testInfo.outputPath('navigation-shell.png') });
});

test('navigates through Plan and Calendar in one document and sends Back to Today', async ({ page }) => {
  await page.goto('/today');
  const original = await page.evaluate(() => performance.timeOrigin);
  await page.getByRole('link', { name: 'برنامه‌ریز' }).click();
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole('heading', { name: 'برنامه‌ریز' })).toBeInViewport();
  await page.getByRole('link', { name: 'تقویم' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(page.getByRole('heading', { name: 'تقویم' })).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole('link', { name: 'امروز' })).toHaveAttribute('aria-current', 'page');
  // WebKit can shift timeOrigin rounding by ~1 ms after keyboard activation; a document replacement shifts it by far more.
  expect(Math.abs((await page.evaluate(() => performance.timeOrigin)) - original)).toBeLessThan(50);
});

test('closing a sheet on Plan keeps the Plan tab', async ({ page }) => {
  await page.goto('/plan');
  await expect(page.getByRole('heading', { name: 'برنامه‌ریز' })).toBeInViewport();
  const fab = page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه' });
  const sheet = page.getByRole('dialog', { name: 'افزودن وظیفه' });

  await fab.click();
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'بستن' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole('link', { name: 'برنامه‌ریز' })).toHaveAttribute('aria-current', 'page');

  await fab.click();
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole('link', { name: 'برنامه‌ریز' })).toHaveAttribute('aria-current', 'page');
});

test('choosing a tab from the Settings guide opens it without jumping to Today', async ({ page }) => {
  await page.goto('/today');
  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  const guide = settings.getByRole('button', { name: /راهنما و درباره بجنب/ });
  await expect(guide).toBeVisible();
  await guide.click();
  await settings.getByRole('button', { name: /راهنمای بخش‌ها/ }).click();

  const picker = page.getByRole('dialog', { name: 'راهنمای بخش‌ها' });
  await expect(picker).toBeVisible();
  const planRow = picker.locator('li').filter({ has: page.locator('strong', { hasText: /^برنامه‌ریز$/ }) });
  await planRow.getByRole('button').click();

  await expect(page).toHaveURL(/\/plan$/);
  await expect(page.getByRole('link', { name: 'برنامه‌ریز' })).toHaveAttribute('aria-current', 'page');
});

test('honors a direct Analytics URL and lets Back return to Today', async ({ page }) => {
  await page.goto('/analytics');
  await expect(page.getByRole('heading', { name: 'آمار' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'آمار' })).toHaveAttribute('aria-current', 'page');
  await page.goBack();
  await expect(page).toHaveURL(/\/today$/);
});

test('Back and Escape dismiss Settings on Today and omit gear on other tabs', async ({ page }) => {
  await page.goto('/today');
  const todayPanel = page.locator('.tab-panel[data-tab="/today"]');
  const settings = todayPanel.getByRole('button', { name: 'تنظیمات', exact: true });
  await expect(settings).toBeVisible();
  await settings.click();
  const overlay = page.getByRole('dialog', { name: 'تنظیمات' });
  await expect(overlay).toBeVisible();
  await expect(overlay.getByRole('button', { name: 'بستن' })).toBeFocused();
  await expect(page).toHaveURL(/\/today$/);

  await page.goBack();
  await expect(overlay).toHaveCount(0);
  await expect(page).toHaveURL(/\/today$/);
  await expect(settings).toBeFocused();
  await settings.click();
  await page.keyboard.press('Escape');
  await expect(overlay).toHaveCount(0);
  await expect(settings).toBeFocused();

  for (const [tab, link] of [['/calendar', 'تقویم'], ['/plan', 'برنامه‌ریز'], ['/analytics', 'آمار']] as const) {
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${tab}$`));
    await expect(page.locator('.app-shell > .shell-header')).toHaveCount(0);
    await expect(page.locator(`.tab-panel[data-tab="${tab}"]`).getByRole('button', { name: 'تنظیمات', exact: true })).toHaveCount(0);
  }
});

test('shows contextual header actions and a single away reset per route (C01)', async ({ page }) => {
  await page.goto('/today');
  const todayPanel = page.locator('.tab-panel[data-tab="/today"]');
  const todayHeader = todayPanel.locator('header').first();
  await expect(todayHeader.getByRole('button', { name: 'دستیار هوش مصنوعی', exact: true })).toBeVisible();
  await expect(todayPanel.locator('.filter-bar .ai-chip')).toHaveCount(0);
  await expect(todayHeader.getByRole('button', { name: 'امروز', exact: true })).toHaveCount(0);

  await todayPanel.getByRole('button', { name: 'هفته بعد', exact: true }).click();
  await expect(todayPanel.getByRole('button', { name: 'امروز', exact: true })).toHaveCount(1);
  await todayHeader.getByRole('button', { name: 'امروز', exact: true }).click();
  await expect(todayPanel.getByRole('button', { name: 'امروز', exact: true })).toHaveCount(0);

  await page.getByRole('link', { name: 'تقویم', exact: true }).click();
  const calPanel = page.locator('.tab-panel[data-tab="/calendar"]');
  const calHeader = calPanel.locator('header').first();
  await expect(calHeader.getByRole('button', { name: /امروز/ })).toHaveCount(0);
  await calPanel.getByRole('button', { name: 'ماه قبل', exact: true }).click();
  await expect(calPanel.getByRole('button', { name: /امروز/ })).toHaveCount(1);
  await calHeader.getByRole('button', { name: /امروز/ }).click();
  await expect(calPanel.getByRole('button', { name: /امروز/ })).toHaveCount(0);

  await page.getByRole('link', { name: 'برنامه‌ریز', exact: true }).click();
  const planHeader = page.locator('.tab-panel[data-tab="/plan"] header').first();
  await expect(planHeader.getByRole('button', { name: 'دستیار هوش مصنوعی', exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'آمار', exact: true }).click();
  const analyticsPanel = page.locator('.tab-panel[data-tab="/analytics"]');
  const analyticsHeader = analyticsPanel.locator('header').first();
  await expect(analyticsHeader.getByRole('button', { name: 'کارت امروز', exact: true })).toBeVisible();
  await expect(analyticsPanel.locator('.summary-hero .story-btn')).toHaveCount(0);
});

test('uses scroll hysteresis and restores the dock on a direction or tab change', async ({ page }) => {
  await page.goto('/today');
  const dock = page.locator('.dock-chrome');
  await expect(dock).toBeVisible();
  await page.addStyleTag({ content: 'main.app-shell { min-block-size: 200dvh; }' });
  const offset = () => dock.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42);

  await page.evaluate(() => window.scrollTo(0, 7));
  await expect.poll(offset).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 40));
  await expect.poll(offset).toBeGreaterThan(48);
  await page.evaluate(() => window.scrollTo(0, 20));
  await expect.poll(offset).toBe(0);
  await page.evaluate(() => window.scrollTo(0, 55));
  await expect.poll(offset).toBeGreaterThan(48);
  await page.getByRole('link', { name: 'تقویم' }).evaluate((el) => (el as HTMLElement).click());
  await expect(page).toHaveURL(/\/calendar$/);
  await expect.poll(offset).toBe(0);
});

test('loads the stored FAB side before showing the dock', async ({ page }) => {
  await page.goto('/today');
  const fab = page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه' });
  await expect(fab).toBeVisible();
  const snapshot = { ...emptyBackup(1), preferences: { ...firstRunPreferences(), fabOnRight: false } };
  await page.evaluate((snapshot) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('bejonb', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('kv', 'readwrite');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.objectStore('kv').put(snapshot, 'state');
    };
  }), snapshot);
  await page.reload();
  await expect(fab).toBeVisible();
  const dock = await page.getByRole('navigation', { name: 'ناوبری اصلی' }).boundingBox();
  expect((await fab.boundingBox())!.x).toBeLessThan(dock!.x);
});

test('keeps all four dock destinations contained without overlap at 320px and 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/today');
  const nav = page.getByRole('navigation', { name: 'ناوبری اصلی' });
  await expect(nav).toBeVisible();
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });

  for (const theme of ['light', 'dark'] as const) {
    await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    for (const fabOnRight of [true, false]) {
      await page.evaluate((right) => {
        document.querySelector('.dock-chrome')?.classList.toggle('fab-right', right);
      }, fabOnRight);
      for (const label of ['امروز', 'تقویم', 'برنامه‌ریز', 'آمار']) {
        await nav.getByRole('link', { name: label, exact: true }).click();
        await expect(nav.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page');
        const check = await nav.evaluate((el) => {
          const navRect = el.getBoundingClientRect();
          const links = Array.from(el.querySelectorAll('a')).map((a) => ({
            label: a.textContent?.trim() ?? '',
            rect: a.getBoundingClientRect(),
          }));
          const overflowsNav = links.some(
            ({ rect }) => rect.left < navRect.left - 0.5 || rect.right > navRect.right + 0.5,
          );
          let overlaps = false;
          for (let i = 0; i < links.length; i++) {
            for (let j = i + 1; j < links.length; j++) {
              const a = links[i]!.rect;
              const b = links[j]!.rect;
              if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) {
                overlaps = true;
              }
            }
          }
          return { overflowsNav, overlaps, navOverflow: el.scrollWidth > el.clientWidth + 1 };
        });
        expect(check.overflowsNav, `${theme} fabRight=${fabOnRight} ${label} overflows nav`).toBe(false);
        expect(check.overlaps, `${theme} fabRight=${fabOnRight} ${label} overlaps sibling`).toBe(false);
        expect(check.navOverflow, `${theme} fabRight=${fabOnRight} ${label} nav scrollWidth`).toBe(false);
      }
    }
  }
});

test('isolates Today in the initial graph and the other tabs in three dynamic chunks', async () => {
  type Chunk = { file: string; isEntry?: boolean; isDynamicEntry?: boolean; imports?: string[]; dynamicImports?: string[] };
  const manifest: Record<string, Chunk> = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
  const entry = Object.keys(manifest).find((key) => manifest[key]?.isEntry);
  expect(entry).toBeDefined();
  const staticImports = new Set<string>();
  const visit = (key: string) => {
    if (staticImports.has(key)) return;
    staticImports.add(key);
    for (const next of manifest[key]?.imports ?? []) visit(next);
  };
  visit(entry!);
  expect([...staticImports].some((key) => /\/Today-/.test(manifest[key]!.file))).toBe(true);
  const lazyFiles = ['Calendar', 'Plan', 'Analytics'].map((route) => {
    const key = Object.keys(manifest).find((k) => new RegExp(`^assets/${route}-.*\\.js$`).test(manifest[k]!.file));
    expect(key, route).toBeDefined();
    expect(staticImports.has(key!)).toBe(false);
    expect(manifest[key!]?.isDynamicEntry).toBe(true);
    expect([...staticImports].some((parent) => manifest[parent]?.dynamicImports?.includes(key!))).toBe(true);
    return manifest[key!]!.file;
  });
  expect(new Set(lazyFiles).size).toBe(3);
});
