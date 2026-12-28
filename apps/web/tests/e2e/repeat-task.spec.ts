import { expect, test, type Page, type Locator } from '@playwright/test';
import { createStudyItem, emptyBackup, type UniversalBackupSnapshot } from '../../src/lib/domain/model';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T09:30:00+03:30'));
  await page.goto('/today');
});

async function addRepeating(page: Page) {
  const data = emptyBackup(1);
  data.studyItems.original = createStudyItem({
    id: 'original', title: 'شیمی', scheduledDate: '2026-12-24',
    recurrence: { type: 'DAILY', daysOfWeek: [], intervalDays: 1, intervalHours: null, dayOfMonth: null, endDate: null, skippedDates: [] },
  });
  await expect(page.locator('.dock-chrome')).toBeVisible();
  await page.evaluate((snapshot) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('bejonb', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(snapshot, 'state');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), data);
  await page.reload();
  return page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'شیمی' });
}

function snapshot(page: Page): Promise<UniversalBackupSnapshot> {
  return page.evaluate(() => new Promise<UniversalBackupSnapshot>((resolve, reject) => {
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

async function drag(page: Page, row: Locator, x: number, y: number, slow = false) {
  await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await expect(row).toBeInViewport();
  const rect = (await row.boundingBox())!;
  const fromX = rect.x + rect.width / 2;
  const fromY = rect.y + rect.height / 2;
  await page.mouse.move(fromX, fromY);
  await page.mouse.down();
  await page.mouse.move(fromX + x, fromY + y, { steps: 10 });
  if (slow) {
    // Let the stationary pointer lose release velocity.
    await page.mouse.move(fromX + x, fromY + y);
    await page.waitForTimeout(120);
  }
  await page.mouse.up();
}

const scope = (page: Page) => page.getByRole('dialog', { name: /کدوم مورد/ });

test('vertical and short drags snap back, a full swipe completes and undo restores', async ({ page }) => {
  const row = await addRepeating(page);
  await drag(page, row, 12, 105);
  await expect(page.getByRole('dialog', { name: 'جزئیات وظیفه' })).toHaveCount(0);
  await drag(page, row, 25, 0, true);
  await expect(page.getByRole('dialog', { name: 'جزئیات وظیفه' })).toHaveCount(0);
  expect(Object.values((await snapshot(page)).itemCompletions)).toHaveLength(0);
  await drag(page, row, 145, 0, true);
  await expect(page.getByText('تکمیل‌شده‌ها (۱)')).toBeVisible();
  expect(Object.values((await snapshot(page)).itemCompletions)).toEqual([
    expect.objectContaining({ occurrenceDate: '2026-12-24', done: true }),
  ]);
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(row).toBeVisible();
  expect(Object.values((await snapshot(page)).itemCompletions)).toHaveLength(0);
});

test('scoped edit and delete use each choice and Back cancels without writing', async ({ page }) => {
  const row = await addRepeating(page);
  await page.locator('[data-week-date="2026-12-25"]').click();
  await row.getByRole('button', { name: /کنش‌های شیمی/ }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'ویرایش', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'ویرایش وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('زیست');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(scope(page)).toBeVisible();
  await page.goBack();
  await expect(scope(page)).toHaveCount(0);
  expect(Object.values((await snapshot(page)).studyItems)[0]?.title).toBe('شیمی');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await scope(page).getByRole('button', { name: 'این بار و بعدی‌ها' }).click();
  await expect(editor).toHaveCount(0);
  expect(Object.values((await snapshot(page)).studyItems)).toMatchObject([
    { title: 'شیمی', recurrence: { endDate: '2026-12-24' } },
    { title: 'زیست', scheduledDate: '2026-12-25' },
  ]);
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: /کنش‌های شیمی/ }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'حذف وظیفه', exact: true }).click();
  await scope(page).getByRole('button', { name: 'فقط همین یک بار' }).click();
  await expect(row).toHaveCount(0);
  expect(Object.values((await snapshot(page)).studyItems)[0]?.recurrence?.skippedDates).toEqual(['2026-12-25']);
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: /کنش‌های شیمی/ }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'حذف وظیفه', exact: true }).click();
  await scope(page).getByRole('button', { name: 'همه‌ی موارد' }).click();
  await expect(row).toHaveCount(0);
  expect(Object.values((await snapshot(page)).studyItems)[0]?.deletedAt).toEqual(expect.any(Number));
});

test('reduced motion keeps both swipe directions and failed saves show no completion message', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const row = await addRepeating(page);
  await drag(page, row, -145, 0, true);
  // C06: Left swipe opens TaskDetails without writing; explicitly choose move.
  const details = page.getByRole('dialog', { name: 'جزئیات وظیفه' });
  await expect(details).toBeVisible();
  expect(Object.values((await snapshot(page)).studyItems)[0]?.recurrence?.skippedDates).toEqual([]);
  await details.getByRole('button', { name: 'انتقال به روز بعد', exact: true }).click();
  await scope(page).getByRole('button', { name: 'فقط همین یک بار' }).click();
  await expect(row).toHaveCount(0);
  expect(Object.values((await snapshot(page)).studyItems)).toMatchObject([
    { recurrence: { skippedDates: ['2026-12-24'] } }, { scheduledDate: '2026-12-25', recurrence: null },
  ]);
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(row).toBeVisible();

  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      IDBObjectStore.prototype.put = put;
      const request = put.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    };
  });
  await drag(page, row, 145, 0, true);
  await expect(page.getByRole('alert')).toHaveText('ذخیره نشد. دوباره تلاش کن.');
  await expect(page.getByRole('button', { name: 'بازگردانی' })).toHaveCount(0);
  await expect(row).toBeVisible();
  await drag(page, row, 145, 0, true);
  await expect(page.getByText('تکمیل‌شده‌ها (۱)')).toBeVisible();
});


test('sets a specific weekday in the recurrence editor and can dismiss its undo', async ({ page }) => {
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه' }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('مرور درس');
  await editor.locator('summary').filter({ hasText: 'جزئیات' }).click();
  await editor.getByRole('button', { name: 'تکرار: یک‌بار' }).click();
  const recurrence = page.getByRole('dialog', { name: 'تکرار', exact: true });
  await recurrence.getByRole('combobox', { name: 'نوع تکرار' }).selectOption('SPECIFIC_DAYS');
  await expect(recurrence.getByRole('button', { name: 'تایید' })).toBeDisabled();
  await recurrence.getByRole('button', { name: 'پنجشنبه', exact: true }).click();
  await recurrence.getByRole('button', { name: 'تایید' }).click();
  await expect(recurrence).toHaveCount(0);
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
  expect(Object.values((await snapshot(page)).studyItems)[0]?.recurrence)
    .toMatchObject({ type: 'SPECIFIC_DAYS', daysOfWeek: [4] });
  await page.getByRole('button', { name: 'بستن پیام' }).click();
  await expect(page.getByRole('button', { name: 'بازگردانی' })).toHaveCount(0);
});
