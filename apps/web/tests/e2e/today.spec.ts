import { expect, test, type Page } from '@playwright/test';
import type { UniversalBackupSnapshot } from '../../src/lib/domain/model';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T09:30:00+03:30'));
});

async function addTask(page: Page, title: string) {
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill(title);
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
}

function snapshot(page: Page): Promise<UniversalBackupSnapshot | undefined> {
  return page.evaluate(() => new Promise<UniversalBackupSnapshot | undefined>((resolve, reject) => {
    const open = indexedDB.open('bejonb', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv');
      const read = tx.objectStore('kv').get('state');
      tx.oncomplete = () => { db.close(); resolve(read.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}

test('creates on the selected local day, survives reload and tombstones an undone creation', async ({ page }, testInfo) => {
  await page.goto('/today');
  await page.locator('[data-week-date="2026-12-25"]').click();
  await addTask(page, 'مرور فصل');
  await expect(page.getByText('مرور فصل', { exact: true }).first()).toBeVisible();
  expect(Object.values((await snapshot(page))!.studyItems)[0]?.scheduledDate).toBe('2026-12-25');
  await page.reload();
  await expect(page.getByText('مرور فصل', { exact: true }).first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('today-390x844.png') });
  await addTask(page, 'تمرین آزمایشی');
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(page.getByRole('button', { name: 'بازگردانی' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('تمرین آزمایشی', { exact: true })).toHaveCount(0);
  expect(Object.values((await snapshot(page))!.studyItems).find(({ title }) => title === 'تمرین آزمایشی')?.deletedAt)
    .toEqual(expect.any(Number));
});

test('completes a one-off through the row actions and undoes its persisted completion', async ({ page }) => {
  await page.goto('/today');
  await addTask(page, 'مطالعهٔ فصل');
  await page.getByRole('button', { name: 'بستن پیام' }).click();
  const row = page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'مطالعهٔ فصل' });
  await row.getByRole('button', { name: /کنش‌های مطالعهٔ فصل/ }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'تکمیل وظیفه', exact: true }).click();
  await expect(page.getByText('تکمیل‌شده‌ها (۱)', { exact: true })).toBeVisible();
  await expect.poll(async () => Object.values((await snapshot(page))!.itemCompletions)[0]?.done).toBe(true);
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(page.getByRole('button', { name: 'بازگردانی' })).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'مطالعهٔ فصل' })).toBeVisible();
  const persisted = (await snapshot(page))!;
  expect(Object.values(persisted.studyItems)[0]?.status).toBe('TODO');
  expect(persisted.itemCompletions).toEqual({});
});

test('reports an aborted save without success or an undo and allows retry', async ({ page }) => {
  await page.goto('/today');
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('دوباره ذخیره شود');
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      IDBObjectStore.prototype.put = original;
      const request = original.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    };
  });
  const save = editor.getByRole('button', { name: 'ذخیره' });
  await save.click();
  await expect(editor.getByRole('alert')).toHaveText('ذخیره نشد. دوباره تلاش کن.');
  expect(await snapshot(page)).toBeUndefined();
  await expect(page.getByRole('button', { name: 'بازگردانی' })).toHaveCount(0);
  await save.click();
  await expect(editor).toHaveCount(0);
  expect(Object.values((await snapshot(page))!.studyItems)).toHaveLength(1);
});

test('Back dismisses quick add and native horizontal scrolling selects the Analytics tab', async ({ page }) => {
  await page.goto('/today');
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'افزودن وظیفه' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/today$/);
  const pager = page.locator('.tab-pager');
  await expect(pager).toHaveCSS('scroll-snap-type', 'x mandatory');
  await pager.evaluate((element) => {
    // WebKit's test driver has no native horizontal touch swipe.
    element.dispatchEvent(new WheelEvent('wheel', { deltaX: -element.clientWidth * 3 }));
    element.scrollTo({ left: -element.clientWidth * 3, behavior: 'instant' });
  });
  await expect(page.getByRole('link', { name: 'آمار' })).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveURL(/\/analytics$/);
  await expect(page.getByRole('heading', { name: 'آمار' })).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/\/today$/);
});

test('opens the Jalali month by dragging the week handle and closes it when a day is selected', async ({ page }) => {
  await page.goto('/today');
  const handle = page.getByRole('button', { name: 'تغییر نمای هفته و ماه' });
  await expect(handle).toBeVisible();
  const box = (await handle.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 145, { steps: 12 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-expanded', 'true');
  await page.locator('[data-month-date="2026-12-25"]').click();
  await expect(handle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-week-date="2026-12-25"]')).toHaveAttribute('aria-pressed', 'true');
});

test('shows the Android empty copy, wraps at 200% and keeps the editor above the keyboard inset', async ({ page }) => {
  await page.addInitScript(() => {
    const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, scale: 1, offsetTop: 0 });
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
  });
  await page.goto('/today');
  await expect(page.getByText('برای این روز وظیفه‌ای برنامه‌ریزی نشده', { exact: true })).toBeVisible();
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, 'height', { value: window.innerHeight - 120 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('html')).toHaveCSS('--keyboard-inset', '120px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await expect(dialog.getByRole('button', { name: 'بستن' })).toBeVisible();
  const panel = dialog.locator('.sheet-panel');
  await expect.poll(() => panel.evaluate((element) => element.getAnimations().length)).toBe(0);
  expect((await panel.boundingBox())!.y + (await panel.boundingBox())!.height).toBeLessThanOrEqual(725);
});
