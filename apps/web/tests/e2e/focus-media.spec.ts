import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('loads no media on open, fetches focus-media.json and one asset after tap, and handles denied notifications (W03)', async ({ page }) => {
  const audioRequests: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('focus-media.json') || req.url().includes('/audio/')) {
      audioRequests.push(req.url());
    }
  });

  await page.addInitScript(() => {
    let permission: NotificationPermission = 'default';
    const FakeNotification = function (this: unknown) {} as unknown as typeof Notification;
    Object.defineProperty(FakeNotification, 'permission', { get: () => permission });
    FakeNotification.requestPermission = async () => {
      permission = 'denied';
      return permission;
    };
    Object.defineProperty(window, 'Notification', { value: FakeNotification, configurable: true });
  });

  await seed(page, emptyBackup(1), '/today');
  await page.getByRole('button', { name: 'تمرکز آزاد' }).click();
  const launcher = page.getByRole('dialog', { name: 'شروع تمرکز' });
  await expect(launcher).toBeVisible();
  expect(audioRequests).toEqual([]);

  await launcher.getByRole('button', { name: 'باران' }).click();
  await expect.poll(() => audioRequests.some((url) => url.endsWith('/focus-media.json'))).toBe(true);
  await expect.poll(() => audioRequests.some((url) => url.endsWith('/audio/amb_rain.m4a'))).toBe(true);

  await launcher.getByRole('button', { name: 'اجازه اعلان' }).click();
  await expect(launcher).toContainText('بدون اعلان ادامه می‌دهی.');
  await launcher.getByRole('button', { name: 'شروع' }).click();
  await expect(page.getByRole('dialog', { name: 'تمرکز', exact: true })).toBeVisible();
});
