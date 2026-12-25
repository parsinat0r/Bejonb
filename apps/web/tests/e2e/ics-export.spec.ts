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

  await page.getByRole('grid', { name: 'جدول ماه' }).locator(`[data-date="${today}"]`).click();
  await page.getByRole('dialog').getByRole('button', { name: 'خروجی .ics' }).click();

  const syncDialog = page.getByRole('dialog', { name: 'خروجی تقویم (.ics)' });
  await expect(syncDialog).toBeVisible();
  await expect(syncDialog).toContainText(`bejonb-${today}.ics`);

  const downloadPromise = page.waitForEvent('download');
  await syncDialog.getByRole('button', { name: 'دریافت فایل .ics' }).click();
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
  await seed(page, emptyBackup(1), '/calendar');
  await page.getByRole('button', { name: 'خروجی .ics' }).click();

  const syncDialog = page.getByRole('dialog', { name: 'خروجی تقویم (.ics)' });
  await expect(syncDialog).toContainText('وظیفه قابل خروجی برای این روز ثبت نشده است.');
  await expect(syncDialog.getByRole('button', { name: 'دریافت فایل .ics' })).toBeDisabled();
});
