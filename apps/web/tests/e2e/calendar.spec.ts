import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, stored } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('switches all three calendar systems, navigates months, filters occasions, and adds a task on a selected holiday', async ({ page }) => {
  const snapshot = emptyBackup(1);
  // Seed a task on 2026-06-04 (14 Khordad 1405, combined official holiday: Ghadir + Imam Khomeini).
  const existing = createStudyItem({
    id: 'item-holiday',
    title: 'مرور زیست',
    scheduledDate: '2026-06-04',
    estimatedMinutes: 30,
  });
  snapshot.studyItems[existing.id] = existing;
  await seed(page, snapshot, '/calendar');

  await expect(page.getByRole('heading', { name: 'تقویم' })).toBeVisible();

  // C05: System picker is owned by Settings, not Calendar.
  await expect(page.getByRole('group', { name: 'نظام تقویم' })).toHaveCount(0);

  // Switch across all three calendar systems via Settings and confirm persistence.
  await page.getByRole('link', { name: 'امروز', exact: true }).click();
  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  await settings.getByRole('button', { name: /تقویم و مناسبت‌ها/ }).click();
  for (const label of ['میلادی', 'قمری', 'شمسی']) {
    await settings.getByRole('radio', { name: label, exact: true }).click();
    await expect(settings.getByRole('radio', { name: label, exact: true })).toBeChecked();
  }
  await settings.getByRole('button', { name: 'بستن', exact: true }).click();
  await page.getByRole('link', { name: 'تقویم', exact: true }).click();

  // Today anchor shows local Jalali, Gregorian and Hijri dates above the month grid.
  const anchor = page.getByLabel('تاریخ امروز');
  await expect(anchor).toContainText('امروز، ۳ دی ۱۴۰۵');
  await expect(anchor).toContainText('24 Dec 2026');

  // Navigate months and verify return-to-today jump appears once in the header.
  const grid = page.getByRole('grid', { name: 'جدول ماه' });
  await page.getByRole('button', { name: 'ماه قبل' }).click();
  await expect(page.locator('.tab-panel[data-tab="/calendar"]').getByRole('button', { name: 'امروز', exact: true })).toHaveCount(1);
  await page.locator('.tab-panel[data-tab="/calendar"] header').getByRole('button', { name: 'امروز', exact: true }).click();

  // Occasion category controls are owned exclusively by Settings, not Calendar (R09).
  for (const label of ['ملی و ایران باستان', 'مذهبی', 'مناسبت‌های جهانی', 'در این روز (تولد و درگذشت)']) {
    await expect(page.getByRole('button', { name: label, exact: true })).toHaveCount(0);
  }

  // Switch to Gregorian via Settings, reload to prove IndexedDB persistence, then navigate to June 2026.
  await page.getByRole('link', { name: 'امروز', exact: true }).click();
  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  await settings.getByRole('button', { name: /تقویم و مناسبت‌ها/ }).click();
  await settings.getByRole('radio', { name: 'میلادی', exact: true }).click();
  await settings.getByRole('button', { name: 'بستن', exact: true }).click();
  await page.getByRole('link', { name: 'تقویم', exact: true }).click();
  await page.reload();
  await expect(page.getByLabel('تاریخ امروز')).toContainText('24 Dec 2026');
  for (let i = 0; i < 12; i++) {
    if ((await grid.locator('[data-date="2026-06-04"]').count()) > 0) break;
    await page.getByRole('button', { name: 'ماه قبل' }).click();
  }
  const holidayCell = grid.locator('[data-date="2026-06-04"]');
  await expect(holidayCell).toBeVisible();
  await expect(holidayCell).toContainText('تعطیل');
  await holidayCell.click();

  const daySheet = page.getByRole('dialog');
  await expect(daySheet).toBeVisible();
  await expect(daySheet).toContainText('عید سعید غدیر خم و رحلت امام خمینی (ره)');
  await expect(daySheet).toContainText('رحلت امام خمینی');
  await expect(daySheet).toContainText('مرور زیست');

  // Add a task through the shared editor and verify it persists after reload.
  await daySheet.getByRole('button', { name: 'افزودن وظیفه' }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('تمرین شیمی');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);

  await expect.poll(async () => {
    const db = await stored(page);
    return Object.values(db.studyItems).some((item) => item.title === 'تمرین شیمی' && item.scheduledDate === '2026-06-04');
  }).toBe(true);

  await page.reload();
  await expect(page).toHaveURL(/\/calendar$/);
  await page.locator('[data-date="2026-06-04"]').click();
  await expect(page.getByRole('dialog')).toContainText('تمرین شیمی');

  // Closing the day sheet with Escape stays on /calendar and the same month.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/\/calendar$/);
  await expect(grid.locator('[data-date="2026-06-04"]')).toBeVisible();
});

test('shows an honest empty day and supports roving keyboard navigation without changing tabs', async ({ page }) => {
  await seed(page, emptyBackup(1), '/calendar');
  const grid = page.getByRole('grid', { name: 'جدول ماه' });
  // 2026-12-24 is 3 Dey 1405 (Thursday); Dey 1405 starts 2026-12-22.
  const cell = grid.locator('[data-date="2026-12-28"]');
  await expect(cell).toBeVisible();

  // Only one cell should be in the Tab order.
  await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);
  await cell.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(grid.locator('[tabindex="0"]')).toHaveAttribute('data-date', '2026-12-29');
  await page.keyboard.press('ArrowRight');
  await expect(grid.locator('[tabindex="0"]')).toHaveAttribute('data-date', '2026-12-28');
  await page.keyboard.press('ArrowDown');
  await expect(grid.locator('[tabindex="0"]')).toHaveAttribute('data-date', '2027-01-04');
  await page.keyboard.press('Home');
  await expect(grid.locator('[tabindex="0"]')).toHaveAttribute('data-date', '2027-01-02');
  await page.keyboard.press('End');
  await expect(grid.locator('[tabindex="0"]')).toHaveAttribute('data-date', '2027-01-08');

  // Open an empty day (no occasions, no tasks).
  await cell.click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toContainText('مناسبتی برای این روز نیست');
  await expect(sheet).toContainText('وظیفه‌ای برای این روز ثبت نشده');
});

test('captures 390x844 calendar month and day sheet screenshots', async ({ page }, testInfo) => {
  await seed(page, emptyBackup(1), '/calendar');
  const month = page.getByRole('grid', { name: 'جدول ماه' });
  await expect(month).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('calendar-month-390x844.png') });

  await month.locator('[data-date="2026-12-25"]').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('calendar-day-sheet-390x844.png') });
});
