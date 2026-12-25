import { expect, test, type Page } from '@playwright/test';
import { createStudyItem, emptyBackup, type UniversalBackupSnapshot } from '../../src/lib/domain/model';
import { formatJalali } from '../../src/lib/domain/date/jalali';
import { daily, override, plan } from '../fixtures/plan-input';

const today = '2026-12-24';
test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

async function seed(page: Page, snapshot = emptyBackup(1)) {
  await page.clock.setFixedTime(new Date('2026-12-24T09:30:00+03:30'));
  await page.goto('/today');
  await expect(page.locator('.dock-chrome')).toBeVisible();
  await page.evaluate((data) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('bejonb', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(data, 'state');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), snapshot);
  await page.goto('/plan');
}

function stored(page: Page): Promise<UniversalBackupSnapshot> {
  return page.evaluate(() => new Promise<UniversalBackupSnapshot>((resolve, reject) => {
    const open = indexedDB.open('bejonb', 1);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv');
      const read = tx.objectStore('kv').get('state');
      tx.oncomplete = () => { db.close(); resolve(read.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }));
}

test('switches every Plan mode and frame, filters rows, and persists the day cap and view', async ({ page }) => {
  const snapshot = emptyBackup(1);
  snapshot.studyPlans.plan = { ...plan, startDate: '2026-12-20', endDate: '2026-12-28' };
  for (const [id, name] of [['bio', 'زیست'], ['physics', 'فیزیک']] as const) {
    snapshot.subjects[id] = { id, name, colorTokenIndex: 0, iconKey: 'book', dailyTargetMinutes: null, weeklyTargetMinutes: null, isArchived: false, sortOrder: 0, createdAt: 1, updatedAt: 1, deletedAt: null };
  }
  snapshot.dayOverrides[today] = override(today, { movedTasks: { 5: '2026-12-25' } });
  await seed(page, snapshot);
  const mode = page.getByRole('combobox', { name: 'نمای برنامه' });
  const frame = page.getByRole('combobox', { name: 'بازه زمانی' });
  const filter = page.getByRole('combobox', { name: 'فیلتر گروه' });
  const day = (date: string) => page.locator(`[data-plan-day="${date}"]`);
  await expect(mode).toHaveValue('LIST');
  await expect(mode.locator('option')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'جعبه مرور' })).toHaveCount(0);

  const entries = [
    ['2026-12-23', 'جزوه زیست', 'bio'],
    [today, 'تمرین فیزیک', 'physics'],
    ['2026-12-25', 'آزمون زیست', 'bio'],
  ] as const;
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await frame.selectOption('WEEK');
  for (const [date, title, subject] of entries) {
    await day(date).getByRole('button', { name: 'افزودن وظیفه به این روز' }).click();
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

  for (const view of ['LIST', 'CALENDAR', 'KANBAN']) {
    await mode.selectOption(view);
    for (const period of ['TODAY', 'WEEK', 'MONTH', 'ALL']) {
      await frame.selectOption(period);
      if (view === 'CALENDAR') await expect(page.getByRole('region', { name: 'تقویم برنامه' }).locator('[data-plan-day]')).toHaveCount(30);
      await expect(page.getByText('تمرین فیزیک', { exact: false })).toHaveCount(1);
      await expect(page.getByText('جزوه زیست', { exact: false })).toHaveCount(period === 'TODAY' ? 0 : 1);
    }
  }
  await expect(page.getByRole('region', { name: 'برای انجام' })).not.toContainText('تمرین فیزیک');
  await expect(page.getByRole('region', { name: 'انجام‌شده' })).toContainText('تمرین فیزیک');
  await filter.selectOption('bio');
  await expect(page.getByText('تمرین فیزیک', { exact: false })).toHaveCount(0);

  await mode.selectOption('LIST');
  await frame.selectOption('TODAY');
  await expect(page.getByText('با این فیلتر وظیفه‌ای نیست')).toBeVisible();
  await filter.selectOption('');
  await frame.selectOption('WEEK');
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

  await page.getByRole('button', { name: 'تاریخ برنامه' }).click();
  const picker = page.getByRole('dialog', { name: 'انتخاب تاریخ' });
  await picker.getByRole('textbox', { name: 'تاریخ شمسی' }).fill('۱۴۰۵/۱۰/۰۴');
  await picker.getByRole('textbox', { name: 'تاریخ شمسی' }).press('Enter');
  await mode.selectOption('KANBAN');
  await filter.selectOption('bio');
  const dock = page.locator('.dock-chrome');
  await dock.getByRole('link', { name: 'امروز', exact: true }).click();
  await dock.getByRole('link', { name: 'برنامه‌ریز', exact: true }).click();
  await page.reload();
  await expect(mode).toHaveValue('KANBAN');
  await expect(frame).toHaveValue('WEEK');
  await expect(filter).toHaveValue('bio');
  await expect(page.getByRole('button', { name: 'تاریخ برنامه' })).toHaveText(formatJalali('2026-12-25', 'long'));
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
  const mode = page.getByRole('combobox', { name: 'نمای برنامه' });
  await mode.selectOption('KANBAN');
  await expect(page.getByRole('region', { name: 'در حال انجام' })).toContainText('مرور فصل');
  await mode.selectOption('LIST');
  await page.getByRole('combobox', { name: 'بازه زمانی' }).selectOption('WEEK');
  await day.getByRole('button', { name: 'تکمیل وظیفه: مرور فصل' }).click();
  await expect.poll(async () => !!(await stored(page)).itemCompletions['series|2026-12-25']?.done).toBe(true);
  expect((await stored(page)).itemCompletions['series|2026-12-24']).toBeUndefined();
  await day.getByRole('button', { name: 'ویرایش وظیفه' }).click();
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
  await anchor.getByRole('button', { name: 'کنش‌های ردیف' }).click();
  await anchor.getByRole('button', { name: 'انتقال به روز بعد' }).click();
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
  await expect(page.getByText('هنوز وظیفه‌ای برای برنامه نداری')).toBeVisible();
  await expect(page.getByText('هنوز داده‌ای برای نمودار نیست')).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem('bejonb.plan.view', JSON.stringify({ mode: 'CALENDAR', frame: 'WEEK', selectedDate: '2026-02-31', subjectId: null })));
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'نمای برنامه' })).toHaveValue('CALENDAR');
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
    const mode = page.getByRole('combobox', { name: 'نمای برنامه' });
    await mode.focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('combobox', { name: 'بازه زمانی' })).toBeFocused();
    const chart = page.getByRole('table', { name: 'پیشرفت تجمعی' });
    await expect(chart.getByRole('row')).toHaveCount(122);
    await expect(chart).not.toContainText('NaN');
    await expect(chart.getByRole('columnheader', { name: 'انجام‌شده' })).toBeVisible();
    const bounded = await chart.evaluate((table) => table.getBoundingClientRect().right <= innerWidth + 1
      && [...table.querySelectorAll('meter')].every((bar) => bar.getBoundingClientRect().height <= bar.parentElement!.getBoundingClientRect().height));
    expect(bounded).toBe(true);
    await page.getByRole('button', { name: 'ویرایش ظرفیت روز' }).click();
    const dialog = page.getByRole('dialog', { name: 'ظرفیت روز' });
    await expect(dialog.getByRole('slider')).toBeVisible();
    await dialog.getByRole('slider').press('ArrowRight');
    await dialog.getByRole('button', { name: 'ذخیره' }).click();
    await expect(dialog).toHaveCount(0);
  });
}
