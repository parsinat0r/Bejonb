import { expect, test, type Page } from '@playwright/test';
import { createStudyItem, emptyBackup, firstRunPreferences } from '../../src/lib/domain/model';
import { formatJalali } from '../../src/lib/domain/date/jalali';
import { daily, override, plan } from '../fixtures/plan-input';

import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

const modeLabel = { LIST: 'فهرست', CALENDAR: 'ماه', KANBAN: 'برد', REVIEW: 'مرور' } as const;
const frameLabel = { TODAY: 'روز', WEEK: 'هفته', MONTH: 'ماه', ALL: 'همه' } as const;
const openViews = async (page: Page) => {
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  return page.getByRole('dialog', { name: 'نمای برنامه' });
};
const selectMode = async (page: Page, mode: keyof typeof modeLabel) => {
  const sheet = await openViews(page);
  await sheet.getByRole('group', { name: 'نوع نمایش' }).getByRole('button', { name: modeLabel[mode], exact: true }).click();
  await expect(sheet).toHaveCount(0);
};
const selectFrame = async (page: Page, frame: keyof typeof frameLabel) => {
  const sheet = await openViews(page);
  await sheet.getByRole('group', { name: 'بازه زمانی' }).getByRole('button', { name: frameLabel[frame], exact: true }).click();
  await expect(sheet).toHaveCount(0);
};
const modeBtn = (page: Page, mode: keyof typeof modeLabel) =>
  page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('group', { name: 'نوع نمایش' }).getByRole('button', { name: modeLabel[mode], exact: true });
const frameBtn = (page: Page, frame: keyof typeof frameLabel) =>
  page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('group', { name: 'بازه زمانی' }).getByRole('button', { name: frameLabel[frame], exact: true });

test('switches every Plan mode and frame, filters rows, and persists the day cap and view', async ({ page }) => {
  test.setTimeout(60_000);
  const snapshot = emptyBackup(1);
  snapshot.studyPlans.plan = { ...plan, startDate: '2026-12-20', endDate: '2026-12-28' };
  for (const [id, name] of [['bio', 'زیست'], ['physics', 'فیزیک']] as const) {
    snapshot.subjects[id] = { id, name, colorTokenIndex: 0, iconKey: 'book', dailyTargetMinutes: null, weeklyTargetMinutes: null, isArchived: false, sortOrder: 0, createdAt: 1, updatedAt: 1, deletedAt: null };
  }
  snapshot.dayOverrides[today] = override(today, { movedTasks: { 5: '2026-12-25' } });
  snapshot.preferences = { ...firstRunPreferences(), reviewBoxEnabled: true };
  await seed(page, snapshot);
  const selectGroup = async (value: string) => {
    const sheet = await openViews(page);
    await sheet.getByRole('combobox', { name: 'فیلتر گروه' }).selectOption(value);
    await expect(sheet).toHaveCount(0);
  };
  const goToDate = async (jalaliNumeric: string) => {
    const sheet = await openViews(page);
    await sheet.getByRole('button', { name: 'رفتن به تاریخ' }).click();
    const picker = page.getByRole('dialog', { name: 'انتخاب تاریخ' });
    await picker.getByRole('textbox', { name: 'تاریخ شمسی' }).fill(jalaliNumeric);
    await picker.getByRole('textbox', { name: 'تاریخ شمسی' }).press('Enter');
    await expect(picker).toHaveCount(0);
  };
  const day = (date: string) => page.locator(`[data-plan-day="${date}"]`);
  const initialSheet = await openViews(page);
  await expect(modeBtn(page, 'LIST')).toHaveAttribute('aria-pressed', 'true');
  await expect(initialSheet.getByRole('group', { name: 'نوع نمایش' }).getByRole('button')).toHaveCount(4);
  await initialSheet.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(initialSheet).toHaveCount(0);

  const entries = [
    ['2026-12-23', 'جزوه زیست', 'bio'],
    [today, 'تمرین فیزیک', 'physics'],
    ['2026-12-25', 'آزمون زیست', 'bio'],
  ] as const;
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await selectFrame(page, 'WEEK');
  for (const [date, title, subject] of entries) {
    await day(date).getByRole('button', { name: /افزودن وظیفه به / }).click();
    await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill(title);
    await editor.getByRole('combobox', { name: 'گروه', exact: true }).selectOption(subject);
    await editor.getByRole('button', { name: 'ذخیره' }).click();
    await expect(editor).toHaveCount(0);
    await expect(day(date).getByText(title)).toBeVisible();
    await page.getByRole('button', { name: 'بستن پیام' }).click();
  }
  await day(today).getByRole('button', { name: 'تکمیل وظیفه: تمرین فیزیک' }).click();
  await expect(page.getByText('وظیفه انجام شد')).toBeVisible();
  await page.getByRole('button', { name: 'بستن پیام' }).click();

  // R11: Month mode shows full 30-day Jalali grid independent of saved frame.
  await selectFrame(page, 'TODAY');
  await selectMode(page, 'CALENDAR');
  const cal = page.getByRole('region', { name: 'تقویم برنامه' });
  await expect(cal.locator('[data-plan-day]')).toHaveCount(30);
  await expect(cal.locator('[data-plan-day="2026-12-23"]')).toContainText('۱');
  await expect(cal.locator('[data-plan-day="2026-12-25"]')).toContainText('۱');
  const calViews = await openViews(page);
  await expect(calViews.getByRole('group', { name: 'بازه زمانی' })).toHaveCount(0);
  await calViews.getByRole('group', { name: 'نوع نمایش' }).getByRole('button', { name: 'فهرست', exact: true }).click();
  await expect(calViews).toHaveCount(0);

  // Returning to LIST restores prior frame (TODAY).
  const restoredSheet = await openViews(page);
  await expect(frameBtn(page, 'TODAY')).toHaveAttribute('aria-pressed', 'true');
  await restoredSheet.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(restoredSheet).toHaveCount(0);

  for (const period of ['TODAY', 'WEEK', 'MONTH', 'ALL'] as const) {
    await selectFrame(page, period);
    const active = page.locator('.tab-panel[data-active="true"]');
    await expect(active.locator('[data-today-row]').filter({ hasText: 'تمرین فیزیک' })).toHaveCount(1);
    await expect(active.locator('[data-today-row]').filter({ hasText: 'جزوه زیست' })).toHaveCount(period === 'TODAY' ? 0 : 1);
  }

  await selectMode(page, 'KANBAN');
  await expect(page.getByRole('region', { name: 'برای انجام' })).not.toContainText('تمرین فیزیک');
  await expect(page.getByRole('region', { name: 'انجام‌شده' })).toContainText('تمرین فیزیک');
  await selectGroup('bio');
  await expect(page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'تمرین فیزیک' })).toHaveCount(0);

  await selectMode(page, 'LIST');
  await selectFrame(page, 'TODAY');
  await expect(page.getByText('با این گروه چیزی پیدا نشد.')).toBeVisible();
  await selectGroup('');
  await selectFrame(page, 'WEEK');
  const capButton = day(today).getByRole('button', { name: 'ویرایش ظرفیت روز' });
  const cap = page.getByRole('dialog', { name: 'ظرفیت روز' });
  await capButton.click();
  await cap.getByRole('slider').fill('45');
  await cap.getByRole('button', { name: 'ذخیره' }).click();
  await expect(cap).toHaveCount(0);
  expect((await stored(page)).dayOverrides[today]?.customCapMinutes).toBe(45);
  expect((await stored(page)).studyPlans.plan?.dailyCapMinutes).toBe(90);
  await expect(page.getByText('ظرفیت روز ذخیره شد')).toBeVisible();
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect.poll(async () => (await stored(page)).dayOverrides[today]?.customCapMinutes).toBeNull();
  expect((await stored(page)).dayOverrides[today]?.movedTasks).toEqual({ 5: '2026-12-25' });
  await capButton.click();
  await cap.getByRole('slider').fill('45');
  await cap.getByRole('button', { name: 'ذخیره' }).click();
  await expect(cap).toHaveCount(0);

  await goToDate('۱۴۰۵/۱۰/۰۴');
  await selectMode(page, 'KANBAN');
  await selectGroup('bio');
  const dock = page.locator('.dock-chrome');
  await dock.getByRole('link', { name: 'امروز', exact: true }).click();
  await dock.getByRole('link', { name: 'برنامه‌ریز', exact: true }).click();
  await page.reload();
  const afterReload = await openViews(page);
  await expect(modeBtn(page, 'KANBAN')).toHaveAttribute('aria-pressed', 'true');
  await expect(frameBtn(page, 'WEEK')).toHaveAttribute('aria-pressed', 'true');
  await expect(afterReload.getByRole('combobox', { name: 'فیلتر گروه' })).toHaveValue('bio');
  await afterReload.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(afterReload).toHaveCount(0);
  await dock.getByRole('button', { name: 'افزودن وظیفه' }).click();
  await expect(editor.getByRole('button', { name: 'تاریخ: فردا' })).toBeVisible();
  await editor.getByRole('button', { name: 'بستن', exact: true }).click();
  expect((await stored(page)).dayOverrides[today]?.customCapMinutes).toBe(45);
});

test('completes, edits and moves only the selected recurring occurrence', async ({ page }) => {
  const snapshot = emptyBackup(1);
  snapshot.studyItems.series = createStudyItem({
    id: 'series', title: 'مرور فصل', status: 'IN_PROGRESS', scheduledDate: today, recurrence: daily,
  });
  await seed(page, snapshot);
  const day = page.locator('[data-plan-day="2026-12-25"]');
  await selectMode(page, 'KANBAN');
  await expect(page.getByRole('region', { name: 'در حال انجام' })).toContainText('مرور فصل');
  await selectMode(page, 'LIST');
  await selectFrame(page, 'WEEK');
  await day.getByRole('button', { name: 'تکمیل وظیفه: مرور فصل' }).click();
  await expect.poll(async () => !!(await stored(page)).itemCompletions['series|2026-12-25']?.done).toBe(true);
  expect((await stored(page)).itemCompletions['series|2026-12-24']).toBeUndefined();
  await day.getByRole('button', { name: /جزئیات و ویرایش مرور فصل/ }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'ویرایش', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'ویرایش وظیفه' });
  await expect(editor.getByRole('button', { name: 'تاریخ: فردا' })).toBeVisible();
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('مرور دوم');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await page.getByRole('button', { name: 'فقط همین یک بار' }).click();
  await expect(day.getByText('مرور دوم', { exact: false })).toBeVisible();
  await expect(page.locator('[data-plan-day="2026-12-24"]').getByText('مرور فصل', { exact: false })).toBeVisible();
  const items = Object.values((await stored(page)).studyItems);
  expect(items.find((item) => item.title === 'مرور دوم')?.scheduledDate).toBe('2026-12-25');

  const anchor = page.locator('[data-plan-day="2026-12-24"]');
  await anchor.getByRole('button', { name: /کنش‌های مرور فصل/ }).click();
  await page.getByRole('dialog', { name: 'جزئیات وظیفه' }).getByRole('button', { name: 'انتقال به روز بعد' }).click();
  await page.getByRole('button', { name: 'فقط همین یک بار' }).click();
  await expect(anchor.getByText('مرور فصل', { exact: false })).toHaveCount(0);
  await expect(day.getByText('مرور فصل', { exact: false })).toBeVisible();
  const moved = (await stored(page)).studyItems;
  expect([...(moved.series?.recurrence?.skippedDates ?? [])].sort()).toEqual(['2026-12-24', '2026-12-25']);
  expect(Object.values(moved).find(({ title, id }) => title === 'مرور فصل' && id !== 'series'))
    .toMatchObject({ scheduledDate: '2026-12-25', originalDate: '2026-12-24', recurrence: null });
});

test('shows empty states and restores today when the session date is impossible', async ({ page }) => {
  await seed(page);
  await expect(page.getByText('برای امروز چیزی نچیدی.')).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem('bejonb.plan.view', JSON.stringify({ mode: 'CALENDAR', frame: 'WEEK', selectedDate: '2026-02-31', subjectId: null })));
  await page.reload();
  await expect(page.getByRole('region', { name: 'تقویم برنامه' })).toBeVisible();
  await expect(page.locator('[data-plan-day="2026-12-24"]')).toHaveCount(1);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`keeps controls and burnup readable at 200% in ${colorScheme} with reduced motion`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    const snapshot = emptyBackup(1);
    snapshot.preferences = { ...snapshot.preferences, darkMode: colorScheme };
    snapshot.studyPlans.plan = { ...plan, startDate: today, endDate: '2028-01-01' };
    snapshot.studyItems.bio = createStudyItem({ id: 'bio', title: 'زیست', scheduledDate: today, status: 'DONE' });
    await seed(page, snapshot);
    await page.addStyleTag({ content: ':root { font-size: 200%; }' });
    await expect(page.locator('.tab-panel[data-tab="/plan"]')).toHaveAttribute('data-active', 'true');
    const views = page.getByRole('button', { name: 'نمای برنامه', exact: true });
    await expect(views).toBeVisible();
    await views.focus();
    await expect(views).toBeFocused();
    await views.click();
    await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'پیشرفت تجمعی' }).click();
    const burnup = page.getByRole('dialog', { name: 'پیشرفت تجمعی' });
    await expect(burnup.getByText(/انجام‌شده: .* از .* دقیقه/)).toBeVisible();
    await burnup.getByText('جزئیات پیشرفت').click();
    const chart = burnup.getByRole('table', { name: 'پیشرفت تجمعی' });
    await expect(chart.getByRole('row')).toHaveCount(122);
    await expect(chart).not.toContainText('NaN');
    await expect(chart.getByRole('columnheader', { name: 'انجام‌شده' })).toBeVisible();
    const bounded = await chart.evaluate((table) => table.getBoundingClientRect().right <= innerWidth + 1
      && [...table.querySelectorAll('meter')].every((bar) => bar.getBoundingClientRect().height <= bar.parentElement!.getBoundingClientRect().height));
    expect(bounded).toBe(true);
    await burnup.getByRole('button', { name: 'بستن', exact: true }).click();
    await expect(burnup).toHaveCount(0);
    await page.getByRole('button', { name: 'ویرایش ظرفیت روز' }).click();
    const dialog = page.getByRole('dialog', { name: 'ظرفیت روز' });
    await expect(dialog.getByRole('slider')).toBeVisible();
    await dialog.getByRole('slider').press('ArrowRight');
    await dialog.getByRole('button', { name: 'ذخیره' }).click();
    await expect(dialog).toHaveCount(0);
  });
}
