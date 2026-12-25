import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { localDateTimeToEpoch } from '../../src/lib/domain/date/gregorian';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('shows honest empty state on no data, then displays grounded focus rhythm, heat detail, and manual mock validation (W06)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/analytics');
  await expect(page.getByText('هنوز جلسه‌ای ثبت نکردی')).toBeVisible();

  const snapshot = emptyBackup(1);
  const doneTask = createStudyItem({ id: 't1', title: 'زیست', scheduledDate: today, estimatedMinutes: 40, status: 'DONE' });
  snapshot.studyItems[doneTask.id] = doneTask;
  snapshot.itemCompletions['t1|ONCE'] = {
    itemId: 't1', occurrenceDate: 'ONCE', done: true, actualMinutes: 35,
    completedAt: localDateTimeToEpoch(today, '23:30', 'Asia/Tehran')!,
    updatedAt: 1, deletedAt: null,
  };
  snapshot.studySessions['s1'] = {
    id: 's1', taskId: null, subject: 'عمومی', localDate: today, durationMinutes: 35,
    startedAt: localDateTimeToEpoch(today, '23:30', 'Asia/Tehran')!,
    endedAt: localDateTimeToEpoch(today, '23:30', 'Asia/Tehran')! + 35 * 60_000,
    updatedAt: 1, deletedAt: null, itemId: 't1',
  };

  await seed(page, snapshot, '/analytics');
  const panel = page.locator('.tab-panel[data-tab="/analytics"]');
  await expect(panel.getByText('تمرکز ثبت‌شده')).toBeVisible();
  await expect(panel.getByText('۳۵ دقیقه').first()).toBeVisible();

  // Heat cell detail shows exact task and focus numbers.
  await page.locator(`[data-heat-date="${today}"]`).click();
  await expect(page.getByRole('status', { name: 'جزئیات روز' })).toContainText('۳۵ دقیقه');

  // Add manual mock result with Persian decimal and reject invalid >100.
  await page.getByRole('button', { name: 'ثبت نتیجه آزمون' }).click();
  const dialog = page.getByRole('dialog', { name: 'ثبت نتیجه آزمون' });
  await dialog.getByRole('textbox', { name: 'عنوان آزمون' }).fill('آزمون آزمایشی');
  await dialog.getByRole('textbox', { name: 'درصد (۰ تا ۱۰۰)' }).fill('۱۰۱');
  await dialog.getByRole('button', { name: 'ذخیره' }).click();
  await expect(dialog).toContainText('۰ تا ۱۰۰');

  await dialog.getByRole('textbox', { name: 'درصد (۰ تا ۱۰۰)' }).fill('۷۲٫۵');
  await dialog.getByRole('button', { name: 'ذخیره' }).click();
  await expect(dialog).toHaveCount(0);

  const db = await stored(page);
  expect(Object.values(db.mockResults)[0]).toMatchObject({ title: 'آزمون آزمایشی', scorePercent: 72.5, source: 'manual' });
  expect(Object.values(db.studySessions)[0]?.durationMinutes).toBe(35);
});
