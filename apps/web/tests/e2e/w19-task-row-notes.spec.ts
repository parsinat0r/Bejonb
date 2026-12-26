import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('preserves multiline notes, mixed title, priority/repeat labels, and actual vs estimated duration (W19)', async ({ page }) => {
  const snap = emptyBackup(1);
  snap.studyItems['w19-1'] = createStudyItem({
    id: 'w19-1',
    title: 'مرور فصل Neurology - Stroke (D13)',
    scheduledDate: today,
    priority: 'P1',
    estimatedMinutes: 25,
    notes: 'خط اول\n  خط دوم با فاصله',
    recurrence: { type: 'DAILY', daysOfWeek: [], intervalDays: 1, intervalHours: null, dayOfMonth: null, endDate: null, skippedDates: [] },
  });
  snap.itemCompletions['w19-1|' + today] = {
    itemId: 'w19-1',
    occurrenceDate: today,
    done: false,
    actualMinutes: 12,
    completedAt: null,
    updatedAt: 1,
    deletedAt: null,
  };
  await seed(page, snap, '/today');

  const row = page.locator('.tab-panel[data-active="true"] [data-today-row]').first();
  await expect(row).toContainText('P1');
  await expect(row).toContainText('تکراری');
  await expect(row).toContainText('ثبت‌شده ۱۲ دقیقه / ۲۵ دقیقه');
  await row.getByRole('button', { name: 'جزئیات و ویرایش مرور فصل Neurology - Stroke (D13)' }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'ویرایش', exact: true }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('یادداشت')).toHaveValue('خط اول\n  خط دوم با فاصله');

  const db = await stored(page);
  expect(db.studyItems['w19-1']?.notes).toBe('خط اول\n  خط دوم با فاصله');
});
