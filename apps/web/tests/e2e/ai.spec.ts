import { expect, test } from '@playwright/test';

const PROPOSAL_JSON = JSON.stringify({
  summaryFa: 'یک وظیفه برای امروز آماده است',
  tasksToCreate: [{ title: 'خلاصه‌نویسی زیست', estimatedMinutes: 25, priority: 'P2' }],
  tasksToDelete: [{ id: 'missing-id', reason: 'تست' }],
});

test.use({ serviceWorkers: 'block' });

test('zero-key assistant, BYOK CORS guidance, and key isolation', async ({ page }) => {
  await page.goto('/today');
  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  await settings.getByRole('button', { name: /داده‌ها و حریم خصوصی/ }).click();
  await settings.getByRole('button', { name: /^دستیار هوش مصنوعی/ }).click();

  // Zero-key path works without any API key
  await page.getByLabel('۲. پاسخ رو اینجا بچسبون').fill(PROPOSAL_JSON);
  await page.getByRole('button', { name: 'بررسی پیشنهادها' }).click();
  await expect(page.getByText('یک وظیفه برای امروز آماده است')).toBeVisible();
  await page.getByRole('button', { name: /اعمال ۱ مورد/ }).click();
  await expect(page.getByText('تغییرات انتخاب‌شده اعمال شدند.')).toBeVisible();

  // Save a dummy key in BYOK settings (separate bejonb-ai DB)
  await page.getByRole('button', { name: 'تنظیمات کلید' }).click();
  await page.getByLabel(/کلید API/).fill('sk-e2e-never-leak-999');
  await page.getByRole('button', { name: 'ذخیره کلید' }).click();
  await expect(page.getByText('کلید فقط روی همین دستگاه ذخیره شد.')).toBeVisible();

  // Stub testConnection success (including CORS preflight) — must NOT create any task
  await page.route(/generativelanguage\.googleapis\.com/, async (route) => {
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': 'POST, OPTIONS',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: cors });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: cors,
      contentType: 'application/json',
      body: JSON.stringify({
        candidates: [{ content: { parts: [{ text: PROPOSAL_JSON }] } }],
      }),
    });
  });
  await page.getByRole('button', { name: 'تست اتصال' }).click();
  await expect(page.getByText('اتصال با Google Gemini برقرار شد')).toBeVisible();

  // Stub CORS/network failure on direct call — must offer zero-key fallback
  await page.unroute(/generativelanguage\.googleapis\.com/);
  await page.route(/generativelanguage\.googleapis\.com/, (route) => route.abort('failed'));
  await page.getByRole('button', { name: 'اتصال مستقیم', exact: true }).click();
  await page.getByLabel('درخواست به دستیار').fill('برنامه امروز');
  await page.getByRole('button', { name: 'دریافت پیشنهاد' }).click();
  await expect(page.getByText(/درخواست مستقیم از مرورگر مسدود شد/)).toBeVisible();
  await page.getByRole('button', { name: 'رفتن به مسیر بدون کلید' }).click();
  await expect(page.getByLabel('۲. پاسخ رو اینجا بچسبون')).toBeVisible();

  // Key must never appear in bejonb IndexedDB snapshots
  const leaked = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('bejonb', 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction('kv', 'readonly');
    const state = await new Promise<unknown>((resolve) => {
      const r = tx.objectStore('kv').get('state');
      r.onsuccess = () => resolve(r.result);
    });
    db.close();
    return JSON.stringify(state).includes('sk-e2e-never-leak-999');
  });
  expect(leaked).toBe(false);
});
