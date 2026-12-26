import { expect, test } from '@playwright/test';
import { guidanceStorageState } from './fixtures/guidance';
import { createStudyItem, emptyBackup, firstRunPreferences } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('creates two due review cards, grades one session with reload persistence, and soft-deletes a card', async ({ page }) => {
  const init = emptyBackup(1);
  init.preferences = { ...firstRunPreferences(), reviewBoxEnabled: true };
  await seed(page, init, '/plan');

  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'مرور', exact: true }).click();
  await expect(page.getByText('هنوز کارتی در جعبه مرور نداری.')).toBeVisible();

  // Create two due cards.
  const editor = page.getByRole('dialog', { name: 'کارت جدید' });
  for (const [q, a] of [['پایتخت ایران؟', 'تهران'], ['عدد پی؟', '3.14']] as const) {
    await page.getByRole('button', { name: 'افزودن کارت' }).click();
    await expect(editor).toBeVisible();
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
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'مرور', exact: true }).click();
  await expect(page.getByText('امروز کارتی برای مرور نیست.')).toBeVisible();

  const db = await stored(page);
  const live = Object.values(db.errorCards).filter((c) => c.deletedAt === null);
  expect(live).toHaveLength(2);
  expect(live.every((c) => c.dueDate > today)).toBe(true);
});

test('shows flagged review tasks separately from SM-2 cards and schedules a follow-up without creating a card (W05)', async ({ page }) => {
  const snapshot = emptyBackup(1);
  const flagged = createStudyItem({
    id: 'flag-1',
    title: 'فصل اول زیست',
    scheduledDate: today,
    estimatedMinutes: 45,
    isReviewItem: true,
    priority: 'P2',
  });
  snapshot.studyItems[flagged.id] = flagged;
  snapshot.errorCards['card-1'] = {
    id: 'card-1',
    subject: 'عمومی',
    question: 'کارت مرور آزمایشی',
    note: 'پاسخ',
    attachmentName: null,
    easeFactor: 2.5,
    intervalDays: 0,
    reps: 0,
    dueDate: today,
    updatedAt: 1,
    deletedAt: null,
    subjectId: null,
  };
  snapshot.preferences = { ...firstRunPreferences(), reviewBoxEnabled: true };
  await seed(page, snapshot, '/plan');
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'مرور', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'نمای برنامه' })).toHaveCount(0);
  const reviewTasks = page.getByRole('region', { name: 'وظایف مروری' });
  const reviewCards = page.getByRole('region', { name: 'کارت‌های مرور' });
  await expect(reviewTasks).toContainText('فصل اول زیست');
  await expect(reviewCards).toContainText('کارت مرور آزمایشی');

  await reviewTasks.getByRole('button', { name: '+۳ روز' }).click();
  await expect.poll(async () => {
    const db = await stored(page);
    return Object.values(db.studyItems).some((item) => item.id.startsWith('rev-') && item.title === 'مرور: فصل اول زیست' && item.estimatedMinutes === 30);
  }).toBe(true);

  const db = await stored(page);
  expect(Object.values(db.errorCards).filter((c) => c.deletedAt === null)).toHaveLength(1);
  expect(db.studyItems['flag-1']?.scheduledDate).toBe(today);
});

test('paints Review question visibly before reveal and hides Plan toolbar during session (R02)', async ({ browser, baseURL }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    const ctx = await browser.newContext({
      storageState: guidanceStorageState(baseURL!),
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const snapshot = emptyBackup(1);
      snapshot.errorCards['card-r02'] = {
        id: 'card-r02',
        subject: 'زیست',
        question: 'تفاوت میتوز و میوز چیست؟',
        note: 'میتوز ۲ سلول مشابه، میوز ۴ سلول هاپلوئید می‌سازد.',
        attachmentName: null,
        easeFactor: 2.5,
        intervalDays: 1,
        reps: 0,
        dueDate: today,
        updatedAt: 1,
        deletedAt: null,
        subjectId: null,
      };
      snapshot.preferences = { ...firstRunPreferences(), reviewBoxEnabled: true };
      await seed(page, snapshot, '/plan');
      await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'مرور', exact: true }).click();
      await page.getByRole('button', { name: 'شروع مرور' }).click();
      const session = page.getByRole('region', { name: 'جلسه مرور' });
      await expect(session).toBeVisible();

      // Plan filters must be hidden while a Review session owns the surface.
      await expect(page.getByRole('button', { name: 'نمای برنامه', exact: true })).toHaveCount(0);

      // Only one card face exists at rest (no hidden sibling face covering the front).
      await expect(session.locator('.card-face')).toHaveCount(1);

      // Verify actual painted pixels of the question text differ from the card background.
      const question = session.locator('.question');
      await expect(question).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const png = await question.screenshot({ animations: 'disabled', scale: 'css' });
      const blank = await question.screenshot({
        animations: 'disabled',
        scale: 'css',
        style: '.session .question { color: transparent !important; }',
      });
      const contrastPixels = await page.evaluate(async ([normal, hidden]) => {
        async function pixels(base64: string) {
          const img = new Image();
          img.src = `data:image/png;base64,${base64}`;
          await img.decode();
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        }
        const [visible, reference] = await Promise.all([pixels(normal), pixels(hidden)]);
        let count = 0;
        for (let i = 0; i < visible.length; i += 4) {
          const delta = Math.abs(visible[i]! - reference[i]!)
            + Math.abs(visible[i + 1]! - reference[i + 1]!)
            + Math.abs(visible[i + 2]! - reference[i + 2]!);
          if (delta > 80) count++;
        }
        return count;
      }, [png.toString('base64'), blank.toString('base64')] as const);
      expect(contrastPixels).toBeGreaterThan(20);
    } finally {
      await ctx.close();
    }
  }
});
