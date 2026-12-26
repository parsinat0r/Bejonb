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
  await expect(panel.getByText('تمرکز ثبت‌شده در این ۷ روز')).toBeVisible();
  await expect(panel.getByText('۳۵ دقیقه').first()).toBeVisible();

  // Week navigation discs are >= 48px and shifting leaves all-group total stable.
  const allTotal = await panel.locator('.hero-count').textContent();
  const prevWeek = panel.getByRole('button', { name: 'هفته قبل' });
  const prevBox = await prevWeek.boundingBox();
  expect(prevBox?.width).toBeGreaterThanOrEqual(48);
  expect(prevBox?.height).toBeGreaterThanOrEqual(48);
  const rangeBefore = await panel.locator('.range-inline').textContent();
  await prevWeek.click();
  await expect(panel.locator('.range-inline')).not.toHaveText(rangeBefore ?? '');
  await expect(panel.locator('.hero-count')).toHaveText(allTotal ?? '');
  await panel.getByRole('button', { name: 'هفته بعد' }).click();

  // Noninteractive overview grid + accessible 48px daily detail rows.
  await expect(panel.locator('.heat-grid button')).toHaveCount(0);
  await panel.locator('.day-details summary').click();
  const detailRow = panel.locator(`[data-heat-detail="${today}"]`);
  await expect(detailRow).toContainText('۳۵ دقیقه');
  expect((await detailRow.boundingBox())?.height).toBeGreaterThanOrEqual(48);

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
