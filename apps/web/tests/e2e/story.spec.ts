import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { localDateTimeToEpoch } from '../../src/lib/domain/date/gregorian';
import { override } from '../fixtures/plan-input';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('opens study story card, renders 1080x1440 canvas, switches styles, and handles download fallback', async ({ page }) => {
  const snapshot = emptyBackup(1);
  const doneTask = createStudyItem({ id: 't1', title: 'ریاضی', scheduledDate: '2026-12-23', estimatedMinutes: 30, status: 'DONE', legacyTaskId: 1 });
  snapshot.studyItems[doneTask.id] = doneTask;
  snapshot.dayOverrides['2026-12-23'] = override('2026-12-23', { movedTasks: { 1: today } });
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
  await page.getByRole('button', { name: 'فقط ضروری‌ها' }).click();
  await page.getByRole('button', { name: 'کارت امروز' }).click();

  const dialog = page.getByRole('dialog', { name: 'کارت امروز' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('تمرکز ثبت‌شده: ۱ ساعت و ۳۵ دقیقه');
  await expect(dialog).toContainText('زمان وظایف انجام‌شده: ۳۰ دقیقه');
  await expect(dialog).toContainText('وظایف روز: ۱ از ۱ (۱۰۰٪ انجام شده)');
  await expect(dialog).toContainText('پیشرفت کل همهٔ گروه‌ها: ۱ از ۱ (۱۰۰٪)');

  const canvas = dialog.locator('canvas');
  await expect(canvas).toBeVisible();
  const dims = await canvas.evaluate((el: HTMLCanvasElement) => ({ w: el.width, h: el.height }));
  expect(dims).toEqual({ w: 1080, h: 1440 });

  await dialog.getByRole('radio', { name: 'شب آرام' }).click();
  await expect(dialog.getByRole('radio', { name: 'شب آرام' })).toBeChecked();

  await dialog.getByRole('button', { name: 'بستن' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('link', { name: 'آمار', exact: true }).click();
  await page.getByRole('button', { name: 'کارت امروز' }).click();
  await expect(dialog.locator('canvas')).toHaveAttribute('aria-label', /۳ دی ۱۴۰۵/);
  await expect(dialog).toContainText('تمرکز ثبت‌شده: ۱ ساعت و ۳۵ دقیقه');
  await expect(dialog).toContainText('زمان وظایف انجام‌شده: ۳۰ دقیقه');
  await expect(dialog).toContainText('وظایف روز: ۱ از ۱ (۱۰۰٪ انجام شده)');
  await expect(dialog).toContainText('پیشرفت کل همهٔ گروه‌ها: ۱ از ۱ (۱۰۰٪)');
});

test('Analytics uses its displayed week for Story and local today for Add', async ({ page }) => {
  const snapshot = emptyBackup(1);
  snapshot.studySessions.session = {
    id: 'session', taskId: null, subject: 'ریاضی', localDate: today, durationMinutes: 95,
    startedAt: localDateTimeToEpoch(today, '08:00', 'Asia/Tehran')!,
    endedAt: localDateTimeToEpoch(today, '09:35', 'Asia/Tehran')!,
    updatedAt: 1, deletedAt: null, itemId: null,
  };
  await seed(page, snapshot, '/today');
  await page.getByRole('button', { name: 'هفته قبل' }).click();
  await page.getByRole('button', { name: 'هفته قبل' }).click();
  await page.getByRole('link', { name: 'آمار', exact: true }).click();
  const previous = page.getByRole('button', { name: 'هفته قبل' });
  await previous.click();
  const openStory = page.getByRole('button', { name: 'کارت امروز' });
  await openStory.click();
  const dialog = page.getByRole('dialog', { name: 'کارت امروز' });
  const expected = '۲۶ آذر ۱۴۰۵';
  await expect(dialog.locator('canvas')).toHaveAttribute('aria-label', new RegExp(expected));
  await expect(dialog).toContainText('بدون برنامه');
  await expect(dialog.getByLabel('تاریخ کارت امروز')).toHaveValue('2026-12-17');
  await dialog.getByLabel('تاریخ کارت امروز').selectOption('2026-12-16');
  await expect(dialog.locator('canvas')).toHaveAttribute('aria-label', /۲۵ آذر ۱۴۰۵/);
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'ذخیره', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('bejonb-story-2026-12-16.png');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(openStory).toBeFocused();
  await page.locator('.dock-chrome .fab').click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await expect(editor.getByRole('button', { name: 'تاریخ: امروز' })).toBeVisible();
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('مطالعه آزاد');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect.poll(async () => Object.values((await stored(page)).studyItems)
    .find((item) => item.title === 'مطالعه آزاد')?.scheduledDate).toBe(today);
  await openStory.click();
  await page.clock.setFixedTime(new Date('2026-12-25T00:01:00+03:30'));
  await expect(dialog.getByLabel('تاریخ کارت امروز')).toHaveValue('2026-12-17');
  await expect(dialog.locator('canvas')).toHaveAttribute('aria-label', new RegExp(expected));
});
