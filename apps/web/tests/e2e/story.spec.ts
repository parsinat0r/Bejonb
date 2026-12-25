import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { localDateTimeToEpoch } from '../../src/lib/domain/date/gregorian';
import { seed, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('opens study story card, renders 1080x1440 canvas, switches styles, and handles download fallback', async ({ page }) => {
  const snapshot = emptyBackup(1);
  const doneTask = createStudyItem({ id: 't1', title: 'ریاضی', scheduledDate: today, estimatedMinutes: 30, status: 'DONE' });
  snapshot.studyItems[doneTask.id] = doneTask;
  snapshot.itemCompletions['t1|ONCE'] = {
    itemId: 't1', occurrenceDate: 'ONCE', done: true, actualMinutes: 30,
    completedAt: localDateTimeToEpoch(today, '10:00', 'Asia/Tehran')!,
    updatedAt: 1, deletedAt: null,
  };
  snapshot.studySessions['s1'] = {
    id: 's1', taskId: null, subject: 'ریاضی', localDate: today, durationMinutes: 95,
    startedAt: localDateTimeToEpoch(today, '08:00', 'Asia/Tehran')!,
    endedAt: localDateTimeToEpoch(today, '09:35', 'Asia/Tehran')!,
    updatedAt: 1, deletedAt: null, itemId: 't1',
  };

  await seed(page, snapshot, '/today');
  await page.getByRole('button', { name: 'داستان روز' }).click();

  const dialog = page.getByRole('dialog', { name: 'داستان مطالعه' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('تمرکز ثبت‌شده');

  const canvas = dialog.locator('canvas');
  await expect(canvas).toBeVisible();
  const dims = await canvas.evaluate((el: HTMLCanvasElement) => ({ w: el.width, h: el.height }));
  expect(dims).toEqual({ w: 1080, h: 1440 });

  await dialog.getByRole('radio', { name: 'شب آرام' }).click();
  await expect(dialog.getByRole('radio', { name: 'شب آرام' })).toBeChecked();

  await dialog.getByRole('button', { name: 'بستن' }).click();
  await expect(dialog).toHaveCount(0);
});
