import { expect, test, type Page } from '@playwright/test';
import type { UniversalBackupSnapshot } from '../../src/lib/domain/model';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T09:30:00+03:30'));
  await page.goto('/today');
});

async function open(page: Page) {
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه', exact: true }).click();
  return page.getByRole('dialog', { name: 'افزودن وظیفه' });
}

function savedTasks(page: Page) {
  return page.evaluate(() => new Promise<UniversalBackupSnapshot['studyItems']>((resolve, reject) => {
    const open = indexedDB.open('bejonb', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv');
      const read = tx.objectStore('kv').get('state');
      tx.oncomplete = () => { db.close(); resolve(read.result?.studyItems ?? {}); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}

test('saves corrected suggestions and edits a literal title on the existing record', async ({ page }) => {
  const editor = await open(page);
  const title = editor.getByRole('textbox', { name: 'عنوان وظیفه' });
  await expect(title).toBeFocused();
  await title.fill('فردا ساعت ۷ صبح شیمی ۴۵ دقیقه فوری');
  const suggestions = editor.getByRole('group', { name: 'پیشنهادها' });
  for (const label of ['فردا', '۰۷:۰۰', '۴۵ دقیقه', 'فوری']) {
    await expect(suggestions.getByRole('button', { name: label, exact: true })).toBeVisible();
  }
  await expect(editor.locator('[aria-live="polite"]')).toContainText('۴۵ دقیقه');
  await suggestions.getByRole('button', { name: '۴۵ دقیقه', exact: true }).click();
  const duration = page.getByRole('dialog', { name: 'مدت زمان تخمینی' });
  const slider = duration.getByRole('slider');
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('46');
  await duration.getByRole('textbox', { name: 'دقیقه' }).fill('۶۰');
  await duration.getByRole('button', { name: 'تایید' }).click();
  await expect(duration).toHaveCount(0);
  await title.fill('فردا ساعت ۷ صبح شیمی ۳۰ دقیقه فوری');
  await expect(suggestions.getByRole('button', { name: '۱ ساعت', exact: true })).toBeVisible();
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
  await page.locator('[data-week-date="2026-12-25"]').click();
  const row = page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'شیمی' });
  await expect(row).toContainText('۱ ساعت');
  await page.reload();
  await expect(row).toContainText('۰۷:۰۰');
  const [created] = Object.values(await savedTasks(page));
  expect(created).toMatchObject({
    title: 'شیمی', estimatedMinutes: 60, scheduledDate: '2026-12-25', scheduledTime: '07:00', priority: 'P1', recurrence: null, status: 'TODO',
  });
  await row.getByRole('button', { name: /جزئیات و ویرایش شیمی/ }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'ویرایش', exact: true }).click();
  const editing = page.getByRole('dialog', { name: 'ویرایش وظیفه' });
  const editedTitle = 'پس فردا ساعت ۸ شب فیزیک ۳۰ دقیقه اختیاری';
  await editing.getByRole('textbox', { name: 'عنوان وظیفه' }).fill(editedTitle);
  await expect(editing.getByRole('group', { name: 'پیشنهادها' })).toHaveCount(0);
  await editing.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editing).toHaveCount(0);
  const [edited, extra] = Object.values(await savedTasks(page));
  expect(extra).toBeUndefined();
  expect(edited).toMatchObject({ ...created!, title: editedTitle, updatedAt: expect.any(Number) });
});

test('quick add defaults to the selected day for a plain title', async ({ page }) => {
  await page.locator('[data-week-date="2026-12-25"]').click();
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('گزارش فصل');
  await expect(editor.getByRole('group', { name: 'پیشنهادها' })).toHaveCount(0);
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.locator('.tab-panel[data-active="true"] [data-today-row]')).toContainText('گزارش فصل');
  expect(Object.values(await savedTasks(page))[0]?.scheduledDate).toBe('2026-12-25');
});

test('validates typed Jalali and clock entries and reapplies a cleared date suggestion', async ({ page }) => {
  const editor = await open(page);
  const title = editor.getByRole('textbox', { name: 'عنوان وظیفه' });
  await title.fill('مرور فردا ساعت ۷ صبح');
  await editor.getByRole('button', { name: 'حذف تاریخ پیشنهادی' }).click();
  await title.fill('مرور پس فردا ساعت ۷ صبح');
  const dateField = editor.getByRole('button', { name: 'صندوق', exact: true });
  await expect(dateField).toBeVisible();
  await editor.getByRole('button', { name: 'اعمال مجدد تاریخ' }).click();
  await expect(editor.getByRole('button', { name: '۵ دی', exact: true })).toBeVisible();
  await editor.getByRole('button', { name: '۵ دی', exact: true }).click();
  const calendar = page.getByRole('dialog', { name: 'انتخاب تاریخ' });
  const day = calendar.getByRole('button', { name: '۶ دی ۱۴۰۵', exact: true });
  await expect(day).toBeVisible();
  await day.click();
  const typedDate = calendar.getByRole('textbox', { name: 'تاریخ شمسی' });
  await expect(typedDate).toHaveValue('۱۴۰۵/۱۰/۰۶');
  await typedDate.fill('۱۴۰۵/۱۲/۳۰');
  await expect(calendar.getByRole('button', { name: 'تایید' })).toBeDisabled();
  await typedDate.fill('۱۴۰۵/۱۰/۰۶');
  await typedDate.press('Enter');
  await expect(calendar).toHaveCount(0);
  await editor.getByRole('button', { name: '۰۷:۰۰', exact: true }).click();
  const clock = page.getByRole('dialog', { name: 'انتخاب ساعت' });
  const typedTime = clock.getByRole('textbox', { name: 'ساعت (۲۴ ساعته)' });
  await typedTime.fill('۲۵:۰۰');
  await expect(clock.getByRole('button', { name: 'تایید' })).toBeDisabled();
  await typedTime.fill('١٧:٣٠');
  await clock.getByRole('button', { name: 'تایید' }).click();
  await expect(clock).toHaveCount(0);
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
  expect(Object.values(await savedTasks(page))[0]).toMatchObject({
    scheduledDate: '2026-12-27', scheduledTime: '17:30',
  });
});

test('keeps focus and save reachable with keyboard inset and 200% text', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const viewport = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0 });
    Object.defineProperty(viewport, 'height', { get: () => window.innerHeight, configurable: true });
    Object.defineProperty(window, 'visualViewport', { value: viewport, configurable: true });
  });
  await page.reload();
  await expect(page.locator('.dock-chrome')).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, 'height', { value: window.innerHeight - 170 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('html')).toHaveCSS('--keyboard-inset', '170px');
  const enlargement = await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  const editor = await open(page);
  const title = editor.getByRole('textbox', { name: 'عنوان وظیفه' });
  await expect(title).toBeFocused();
  await title.pressSequentially('فردا ساعت ۷ صبح شیمی ۴۵ دقیقه فوری');
  const save = editor.getByRole('button', { name: 'ذخیره' });
  const close = editor.getByRole('button', { name: 'بستن' });
  let reachedSave = false;
  for (let step = 0; step < 24; step++) {
    await page.keyboard.press('Tab');
    const focused = await editor.evaluate((dialog) => {
      const active = document.activeElement;
      const rect = active?.getBoundingClientRect();
      return {
        label: active?.textContent?.trim().slice(0, 60),
        near: rect?.top,
        far: rect?.bottom,
        limit: innerHeight - 169,
        inside: !!rect && dialog.contains(active) && rect.top >= -1 && rect.bottom <= innerHeight - 169,
      };
    });
    expect(focused.inside, JSON.stringify(focused)).toBe(true);
    if (await save.evaluate((node) => node === document.activeElement)) { reachedSave = true; break; }
  }
  expect(reachedSave).toBe(true);
  await expect(close).toBeInViewport();
  await enlargement.evaluate((style) => style.remove());
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport!, 'height', { value: window.innerHeight });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect(page.locator('html')).toHaveCSS('--keyboard-inset', '0px');
  await page.evaluate(() => document.fonts.ready);
  for (const theme of ['light', 'dark'] as const) {
    await page.locator('html').evaluate((html, scheme) => { html.dataset.theme = scheme; }, theme);
    await page.screenshot({ path: testInfo.outputPath(`quick-add-390x844-${theme}.png`), scale: 'css' });
  }
  await page.keyboard.press('Enter');
  await expect(editor).toHaveCount(0);
  expect(Object.values(await savedTasks(page))[0]?.title).toBe('شیمی');
});

test('selects hours and minutes by dragging the clock dial and saves without a date', async ({ page }) => {
  const editor = await open(page);
  const title = editor.getByRole('textbox', { name: 'عنوان وظیفه' });
  await title.fill('خرید فردا ساعت ۷ صبح');
  await editor.getByRole('button', { name: '۰۷:۰۰', exact: true }).click();
  const clock = page.getByRole('dialog', { name: 'انتخاب ساعت' });
  const dial = clock.getByRole('slider', { name: 'ساعت' });
  await expect(dial).toBeInViewport();
  await expect.poll(() => clock.locator('.sheet-panel').evaluate((panel) => panel.getAnimations().length)).toBe(0);
  const box = (await dial.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y - box.height / 3);
  await page.mouse.down();
  await page.mouse.move(x + box.width / 3, y, { steps: 6 });
  await page.mouse.up();
  await expect(clock.getByRole('textbox', { name: 'ساعت (۲۴ ساعته)' })).toHaveValue('۰۳:۰۰');
  const minutes = clock.getByRole('slider', { name: 'دقیقه' });
  await minutes.focus();
  await minutes.press('ArrowUp');
  await expect(clock.getByRole('textbox', { name: 'ساعت (۲۴ ساعته)' })).toHaveValue('۰۳:۰۱');
  await clock.getByRole('button', { name: 'تایید' }).click();
  await expect(clock).toHaveCount(0);
  await editor.getByRole('button', { name: 'حذف تاریخ پیشنهادی' }).click();
  await editor.locator('summary').filter({ hasText: 'جزئیات' }).click();
  await editor.getByRole('button', { name: 'اولویت: عادی' }).click();
  const priority = page.getByRole('dialog', { name: 'اولویت' });
  await priority.getByRole('button', { name: 'بالا', exact: true }).click();
  await expect(priority).toHaveCount(0);
  await title.fill('');
  await expect(editor.getByRole('button', { name: 'ذخیره' })).toBeDisabled();
  await expect(editor.getByRole('button', { name: 'بالا', exact: true })).toBeVisible();
  await title.fill('خرید فردا');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
  expect(Object.values(await savedTasks(page))[0]).toMatchObject({
    scheduledDate: null, scheduledTime: '03:01', priority: 'P2',
  });
});

test('keeps task fields discoverable without a horizontal rail', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const editor = await open(page);
  const fields = editor.locator('.fields');
  const wrapping = (element: Element) => element.scrollWidth - element.clientWidth;
  await expect.poll(() => fields.evaluate(wrapping)).toBeLessThanOrEqual(1);
  const details = editor.locator('summary').filter({ hasText: 'جزئیات' });
  await expect(details).toContainText('اولویت عادی');
  await details.click();
  await expect(editor.getByRole('button', { name: 'اولویت: عادی' })).toBeVisible();
  await expect(editor.getByRole('button', { name: 'تکرار: یک‌بار' })).toBeVisible();
  const title = editor.getByRole('textbox', { name: 'عنوان وظیفه' });
  await title.fill('مرور فردا ساعت ۷ صبح به مدت ۴۵ دقیقه');
  await expect.poll(() => editor.locator('.chips').evaluate(wrapping)).toBeLessThanOrEqual(1);
  await expect(editor.getByRole('button', { name: 'ذخیره' })).toBeInViewport({ ratio: 1 });
});
