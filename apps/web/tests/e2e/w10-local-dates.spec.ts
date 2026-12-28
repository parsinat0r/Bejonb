import { expect, test } from '@playwright/test';
import { guidanceStorageState } from './fixtures/guidance';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';

const FIXED_TIME = new Date('2026-12-24T21:00:00Z');

async function seedAt(page: import('@playwright/test').Page, route: string, snapshot = emptyBackup(1)) {
  await page.clock.install({ time: FIXED_TIME });
  await page.goto(route);
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('bejonb', 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('kv');
        req.result.createObjectStore('attachments', { keyPath: 'name' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(data, 'state');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, snapshot);
  await page.goto(route);
}

test.describe('W10 local dates across routes and export', () => {
  test('uses Asia/Tehran local day (Dec 25) at 2026-12-24T21:00Z', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ storageState: guidanceStorageState(baseURL!), timezoneId: 'Asia/Tehran' });
    const page = await context.newPage();
    await seedAt(page, '/today');
    await expect(page.locator('.tab-panel[data-tab="/today"]').getByText('25 Dec 2026')).toBeVisible();
    await page.getByRole('link', { name: 'تقویم' }).click();
    await expect(page.locator('[role="gridcell"][data-date="2026-12-25"]')).toHaveAttribute('aria-selected', 'true');
    await context.close();
  });

  test('uses America/Los_Angeles local day (Dec 24) and exports exact UTC DTSTART', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ storageState: guidanceStorageState(baseURL!), timezoneId: 'America/Los_Angeles', acceptDownloads: true });
    const page = await context.newPage();
    const snap = emptyBackup(1);
    snap.studyItems['la-1'] = createStudyItem({
      id: 'la-1',
      title: 'جلسه صبح لس‌آنجلس',
      scheduledDate: '2026-12-24',
      scheduledTime: '09:30',
      estimatedMinutes: 30,
    });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
      Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
    });
    await seedAt(page, '/calendar', snap);
    await expect(page.locator('[role="gridcell"][data-date="2026-12-24"]')).toHaveAttribute('aria-selected', 'true');

    // Open export sheet from Settings on Dec 24 and verify DTSTART:20261224T173000Z (PST = UTC-8)
    await page.getByRole('link', { name: 'امروز', exact: true }).click();
    await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
    const settings = page.getByRole('dialog', { name: 'تنظیمات' });
    await settings.getByRole('button', { name: /تقویم و مناسبت‌ها/ }).click();
    await settings.getByRole('button', { name: /افزودن به تقویم گوشی/ }).click();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'دریافت فایل تقویم' }).click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const ics = Buffer.concat(chunks).toString('utf8');
    expect(ics).toContain('DTSTART:20261224T173000Z');
    await context.close();
  });
});
