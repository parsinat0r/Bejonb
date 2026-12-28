import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('exports selected day all-day and timed tasks as a valid .ics download', async ({ page }) => {
  const snapshot = emptyBackup(1);
  const allDay = createStudyItem({
    id: 'all-day-1',
    title: 'مرور کلی، فصل دوم',
    scheduledDate: today,
    scheduledTime: null,
    estimatedMinutes: 30,
  });
  const timed = createStudyItem({
    id: 'timed-1',
    title: 'آزمون شیمی',
    scheduledDate: today,
    scheduledTime: '09:30',
    estimatedMinutes: 45,
  });
  snapshot.studyItems[allDay.id] = allDay;
  snapshot.studyItems[timed.id] = timed;

  await page.addInitScript(() => {
    // Force download fallback even if a browser exposes Web Share.
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
  });
  await seed(page, snapshot, '/calendar');

  // C04: No export controls in Calendar header or DaySheet.
  await expect(page.getByRole('button', { name: /خروجی/ })).toHaveCount(0);
  await page.getByRole('grid', { name: 'جدول ماه' }).locator(`[data-date="${today}"]`).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: /خروجی/ })).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: 'بستن', exact: true }).click();

  // Navigate to Settings via Today gear and export the selected day.
  await page.getByRole('link', { name: 'امروز', exact: true }).click();
  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  await settings.getByRole('button', { name: /تقویم و مناسبت‌ها/ }).click();
  await settings.getByRole('button', { name: /افزودن به تقویم گوشی/ }).click();

  const syncDialog = page.getByRole('dialog', { name: 'فایل تقویم' });
  await expect(syncDialog).toBeVisible();
  await expect(syncDialog).toContainText(`bejonb-${today}.ics`);

  const downloadPromise = page.waitForEvent('download');
  await syncDialog.getByRole('button', { name: 'دریافت فایل تقویم' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`bejonb-${today}.ics`);

  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const content = Buffer.concat(chunks).toString('utf8');

  expect(content).toContain('BEGIN:VCALENDAR\r\n');
  expect(content).toContain('VERSION:2.0\r\n');
  expect(content).toContain(`UID:bejonb-all-day-1-${today}@bejonb.local\r\n`);
  expect(content).toContain('DTSTART;VALUE=DATE:20261224\r\n');
  expect(content).toContain('DTEND;VALUE=DATE:20261225\r\n');
  // 2026-12-24 09:30 Asia/Tehran (+03:30) = 2026-12-24T06:00:00Z
  expect(content).toContain('DTSTART:20261224T060000Z\r\n');
  expect(content).toContain('DURATION:PT45M\r\n');
  expect(content).toContain('END:VCALENDAR\r\n');
});

test('disables export with an honest message on an empty day', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');
  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  await settings.getByRole('button', { name: /تقویم و مناسبت‌ها/ }).click();
  await settings.getByRole('button', { name: /افزودن به تقویم گوشی/ }).click();

  const syncDialog = page.getByRole('dialog', { name: 'فایل تقویم' });
  await expect(syncDialog).toContainText('برای این روز وظیفه‌ای برای خروجی نداری.');
  await expect(syncDialog.getByRole('button', { name: 'دریافت فایل تقویم' })).toBeDisabled();
});
