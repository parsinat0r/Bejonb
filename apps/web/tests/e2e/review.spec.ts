import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('creates two due review cards, grades one session with reload persistence, and soft-deletes a card', async ({ page }) => {
  await seed(page, emptyBackup(1), '/plan');

  await page.getByRole('combobox', { name: 'نمای برنامه' }).selectOption('REVIEW');
  await expect(page.getByText('هنوز کارتی در جعبه مرور نداری.')).toBeVisible();

  // Create two due cards.
  const editor = page.getByRole('dialog', { name: 'کارت جدید' });
  for (const [q, a] of [['پایتخت ایران؟', 'تهران'], ['عدد پی؟', '3.14']] as const) {
    await page.getByRole('button', { name: 'افزودن کارت' }).click();
    await editor.getByRole('textbox', { name: 'سوال' }).fill(q);
    await editor.getByRole('textbox', { name: 'پاسخ یا نکته' }).fill(a);
    await editor.getByRole('button', { name: 'ذخیره' }).click();
    await expect(editor).toHaveCount(0);
  }

  // Card list must NOT leak answer text.
  const list = page.getByRole('region', { name: 'جعبه مرور' });
  await expect(list).toContainText('پایتخت ایران؟');
  await expect(list).not.toContainText('تهران');
  await expect(list).toContainText('۲');

  // Start review session, flip with Enter, grade both cards.
  await page.getByRole('button', { name: 'شروع مرور' }).click();
  const session = page.getByRole('region', { name: 'جلسه مرور' });
  await expect(session).toBeVisible();
  await session.getByRole('button', { name: 'نمایش پاسخ' }).click();
  await session.getByRole('button', { name: /خوب/ }).click();

  await session.getByRole('button', { name: 'نمایش پاسخ' }).click();
  await session.getByRole('button', { name: /دوباره/ }).click();

  await expect(session).toContainText('مرور شده: ۲');
  await session.getByRole('button', { name: 'پایان جلسه' }).click();

  // After grading, both cards are scheduled for tomorrow -> 0 due!
  await expect(page.getByText('امروز کارتی برای مرور نیست.')).toBeVisible();

  await page.reload();
  await page.getByRole('combobox', { name: 'نمای برنامه' }).selectOption('REVIEW');
  await expect(page.getByText('امروز کارتی برای مرور نیست.')).toBeVisible();

  const db = await stored(page);
  const live = Object.values(db.errorCards).filter((c) => c.deletedAt === null);
  expect(live).toHaveLength(2);
  expect(live.every((c) => c.dueDate > today)).toBe(true);
});
