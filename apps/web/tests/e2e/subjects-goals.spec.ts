import { expect, test } from '@playwright/test';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('round-trips two groups, an assigned task and the primary countdown', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T09:30:00+03:30'));
  await page.goto('/today');
  await expect(page.locator('.tab-panel[data-active="true"] summary').filter({ hasText: 'مدیریت' })).toHaveCount(0);

  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  await settings.getByRole('button', { name: /امروز و برنامه‌ریزی/ }).click();
  const groupsBtn = settings.getByRole('button', { name: /^گروه‌ها/ });
  await groupsBtn.click();
  const manager = page.getByRole('dialog', { name: 'مدیریت گروه‌ها' });
  for (const name of ['زیست', 'فیزیک']) {
    await manager.getByRole('textbox', { name: 'نام گروه' }).fill(name);
    await manager.getByRole('button', { name: 'ذخیره گروه' }).click();
    await expect(manager.getByRole('textbox', { name: 'نام گروه' })).toHaveValue('');
    await expect(manager.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await manager.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(manager).toHaveCount(0);
  await expect(groupsBtn).toBeFocused();

  const goalsBtn = settings.getByRole('button', { name: /^هدف‌ها/ });
  await goalsBtn.click();
  const goals = page.getByRole('dialog', { name: 'مدیریت هدف‌ها' });
  const title = 'آزمون جامع زیست‌شناسی و مرور فصل‌های کتاب برای آمادگی آزمون پایان دوره';
  await goals.getByRole('textbox', { name: 'عنوان هدف' }).fill(title);
  await goals.getByRole('button', { name: 'تاریخ هدف' }).click();
  const calendar = page.getByRole('dialog', { name: 'انتخاب تاریخ' });
  await calendar.getByRole('textbox', { name: 'تاریخ شمسی' }).fill('۱۴۰۵/۱۰/۰۵');
  await calendar.getByRole('textbox', { name: 'تاریخ شمسی' }).press('Enter');
  await goals.getByRole('checkbox', { name: 'شمارش معکوس اصلی' }).check();
  await goals.getByRole('button', { name: 'ذخیره هدف' }).click();
  await expect(goals.getByRole('textbox', { name: 'عنوان هدف' })).toHaveValue('');
  await expect(goals.getByRole('button', { name: title, exact: true })).toBeVisible();
  await goals.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(goals).toHaveCount(0);
  await expect(goalsBtn).toBeFocused();
  await settings.getByRole('button', { name: 'بستن', exact: true }).click();

  const countdown = page.getByRole('region', { name: 'شمارش معکوس' });
  await expect(countdown).toContainText('۲ روز مونده');
  const css = await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  const heading = countdown.getByRole('heading', { name: title });
  await expect(heading).toHaveCSS('text-overflow', 'ellipsis');
  expect(await heading.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await css.evaluate((el) => el.remove());

  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه' }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('مرور فصل');
  await editor.getByRole('combobox', { name: 'گروه', exact: true }).selectOption({ label: 'زیست' });
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
  await page.reload();
  const row = page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'مرور فصل' });
  await expect(row).toContainText('زیست');
  await page.getByRole('combobox', { name: 'فیلتر گروه' }).selectOption({ label: 'فیزیک' });
  await expect(row).toHaveCount(0);
  await page.getByRole('combobox', { name: 'فیلتر گروه' }).selectOption({ label: 'همه گروه‌ها' });
  await expect(row).toBeVisible();

  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  await settings.getByRole('button', { name: /امروز و برنامه‌ریزی/ }).click();
  await settings.getByRole('button', { name: /^گروه‌ها/ }).click();
  await manager.getByRole('button', { name: 'زیست', exact: true }).click();
  await manager.getByRole('button', { name: 'حذف گروه' }).click();
  await manager.getByRole('button', { name: 'تایید حذف گروه' }).click();
  await expect(manager.getByRole('button', { name: 'تایید حذف گروه' })).toHaveCount(0);
  await expect(manager.getByRole('button', { name: 'زیست', exact: true })).toHaveCount(0);
  await manager.getByRole('button', { name: 'بستن', exact: true }).click();
  await settings.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(row).toContainText('عمومی');
  await expect(countdown).toContainText('۲ روز مونده');
  await countdown.getByRole('button', { name: 'ویرایش هدف‌ها' }).click();
  await expect(goals).toBeVisible();
  await goals.getByRole('button', { name: 'بستن', exact: true }).click();
  await page.clock.setFixedTime(new Date('2026-12-26T09:30:00+03:30'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(countdown).toContainText('امروز');
});
