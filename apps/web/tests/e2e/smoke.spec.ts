import { expect, test } from '@playwright/test';

test('renders the Persian wordmark and RTL Today shell in Safari/WebKit', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'بجنب' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'امروز', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'برای این روز وظیفه‌ای برنامه‌ریزی نشده' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'تنظیمات', exact: true })).toBeVisible();
  await expect(page.locator('main.app-shell')).toHaveAttribute('dir', 'rtl');
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('400 16px Estedad')))
    .toBe(true);
});
