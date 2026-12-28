import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('starts next-action focus, cycles only eligible tasks, and minimizes to the mini bar (W02)', async ({ page }) => {
  const snapshot = emptyBackup(1);
  const a = createStudyItem({ id: 't-a', title: 'درس اول', scheduledDate: today, scheduledTime: '08:00', estimatedMinutes: 10, priority: 'P1' });
  const b = createStudyItem({ id: 't-b', title: 'درس دوم', scheduledDate: today, scheduledTime: '09:00', estimatedMinutes: 15, priority: 'P2' });
  const blocked = createStudyItem({ id: 't-blk', title: 'قفل‌شده', scheduledDate: today, scheduledTime: '07:00', estimatedMinutes: 10, deps: ['missing'] });
  const future = createStudyItem({ id: 't-fut', title: 'آینده', scheduledDate: today, scheduledTime: '10:00', estimatedMinutes: 10 });
  for (const item of [a, b, blocked, future]) snapshot.studyItems[item.id] = item;

  await seed(page, snapshot, '/today');
  const nextCard = page.locator('.next-card');
  await expect(nextCard).toContainText('درس اول');

  // Cycle only through eligible tasks (never blocked or future).
  await nextCard.getByRole('button', { name: 'عوض کن' }).click();
  await expect(nextCard).toContainText('درس دوم');
  await nextCard.getByRole('button', { name: 'عوض کن' }).click();
  await expect(nextCard).toContainText('درس اول');

  // Start focus on the shown task, minimize, switch tab, reopen, and cancel without logging.
  await nextCard.getByRole('button', { name: 'شروع تمرکز' }).click();
  const launcher = page.getByRole('dialog', { name: 'شروع تمرکز' });
  await expect(launcher).toContainText('درس اول');
  await launcher.getByRole('button', { name: 'تمرکز تکی' }).click();
  await launcher.getByRole('button', { name: 'شروع' }).click();

  const overlay = page.getByRole('dialog', { name: 'تمرکز', exact: true });
  await expect(launcher).toHaveCount(0);
  await expect(overlay).toBeVisible();
  await overlay.getByRole('button', { name: 'کوچک کردن' }).click();

  const mini = page.getByRole('region', { name: 'نوار تمرکز فعال' });
  await expect(mini).toBeVisible();
  await mini.getByRole('button', { name: 'توقف موقت' }).click();
  await expect(mini.getByRole('button', { name: 'ادامه' })).toBeVisible();

  // Switch tab and confirm mini bar persists.
  await page.getByRole('link', { name: 'تقویم' }).click();
  await expect(mini).toBeVisible();
  await mini.getByRole('button', { name: 'باز کردن تمرکز' }).click();
  await expect(overlay).toBeVisible();
  await overlay.getByRole('button', { name: 'ادامه' }).click();

  // Cancel requires confirmation and writes zero studySessions.
  await overlay.getByRole('button', { name: 'لغو' }).click();
  await page.getByRole('button', { name: 'لغو بدون ثبت' }).click();
  await expect(overlay).toHaveCount(0);
  expect(Object.keys((await stored(page)).studySessions)).toHaveLength(0);
});

test('completes a focus session across pause/resume and logs one session on deadline', async ({ page }) => {
  const snapshot = emptyBackup(1);
  const item = createStudyItem({ id: 't-1m', title: 'تمرین کوتاه', scheduledDate: today, scheduledTime: '09:00', estimatedMinutes: 1 });
  snapshot.studyItems[item.id] = item;
  await seed(page, snapshot, '/today');

  await page.locator('.next-card').getByRole('button', { name: 'شروع تمرکز' }).click();
  const launcher = page.getByRole('dialog', { name: 'شروع تمرکز' });
  await launcher.getByRole('button', { name: 'تمرکز تکی' }).click();
  await launcher.getByRole('button', { name: 'شروع' }).click();

  const overlay = page.getByRole('dialog', { name: 'تمرکز', exact: true });
  await expect(launcher).toHaveCount(0);
  await expect(overlay).toBeVisible();

  // Pause for 20s, resume, advance past end.
  const t0 = Date.parse('2026-12-24T09:30:00+03:30');
  await page.clock.setFixedTime(new Date(t0 + 15_000));
  await overlay.getByRole('button', { name: 'مکث' }).click();
  await expect(overlay.getByRole('button', { name: 'ادامه' })).toBeVisible();
  await page.clock.setFixedTime(new Date(t0 + 35_000));
  await overlay.getByRole('button', { name: 'ادامه' }).click();
  await expect(overlay.getByRole('button', { name: 'مکث' })).toBeVisible();
  await page.clock.setFixedTime(new Date(t0 + 85_000));
  await page.clock.runFor(1_500);

  const doneDialog = page.getByRole('dialog', { name: 'جلسه تمرکز تمام شد' });
  await expect(doneDialog).toBeVisible();
  await doneDialog.locator('.done-close').click();

  const db = await stored(page);
  expect(Object.values(db.studySessions)).toHaveLength(1);
  expect(Object.values(db.studySessions)[0]).toMatchObject({ itemId: 't-1m', durationMinutes: 1 });
  expect(db.itemCompletions['t-1m|ONCE']?.actualMinutes).toBe(1);
});

test('opens unlinked free Pomodoro launcher from Today header with explicit labels', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');
  await page.getByRole('button', { name: 'تمرکز آزاد' }).click();
  const launcher = page.getByRole('dialog', { name: 'شروع تمرکز' });
  await expect(launcher).toContainText('پومودوروی آزاد');
  await expect(launcher).toContainText('۱۰۰ دقیقه تمرکز');
  await launcher.getByRole('button', { name: 'شروع' }).click();
  await expect(launcher).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'تمرکز', exact: true })).toBeVisible();
});

test('browser Back from active Focus yields silent mini-bar and stops ambient audio (R03)', async ({ page }) => {
  await page.addInitScript(() => {
    const win = window as unknown as { __audioEvents: Array<{ type: string; src: string }> };
    win.__audioEvents = [];
    const OrigAudio = window.Audio;
    window.Audio = class FakeAudio extends OrigAudio {
      constructor(src?: string) {
        super();
        const url = String(src ?? '');
        this.play = () => {
          win.__audioEvents.push({ type: 'play', src: url });
          return Promise.resolve();
        };
        this.pause = () => {
          win.__audioEvents.push({ type: 'pause', src: url });
        };
      }
    } as typeof Audio;
  });

  await seed(page, emptyBackup(1), '/today');
  await page.getByRole('button', { name: 'تمرکز آزاد' }).click();
  const launcher = page.getByRole('dialog', { name: 'شروع تمرکز' });
  await launcher.getByRole('button', { name: 'باران' }).click();
  await launcher.getByRole('button', { name: 'شروع' }).click();
  await expect(page.getByRole('dialog', { name: 'تمرکز', exact: true })).toBeVisible();

  await page.goBack();
  await expect(page.getByRole('dialog', { name: 'تمرکز', exact: true })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'نوار تمرکز فعال' })).toBeVisible();

  const events = await page.evaluate(() => (window as unknown as { __audioEvents: Array<{ type: string; src: string }> }).__audioEvents);
  const pauses = events.filter((e) => e.type === 'pause');
  expect(pauses.length).toBeGreaterThanOrEqual(1);
});

test('centers Focus aura blob with ring (<=1px), keeps Check visible/disabled below 60s, and offers in-session sound picker (R04)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');
  await page.getByRole('button', { name: 'تمرکز آزاد' }).click();
  const launcher = page.getByRole('dialog', { name: 'شروع تمرکز' });
  await launcher.getByRole('button', { name: 'شروع' }).click();

  const overlay = page.getByRole('dialog', { name: 'تمرکز', exact: true });
  await expect(overlay).toBeVisible();

  // Blob and ring must share exact center (<= 1px on both axes).
  const centers = await overlay.evaluate(() => {
    const ring = document.querySelector('.timer-stage .ring')?.getBoundingClientRect();
    const blob = document.querySelector('.timer-stage .blob')?.getBoundingClientRect();
    if (!ring || !blob) return null;
    return {
      dx: Math.abs((ring.left + ring.width / 2) - (blob.left + blob.width / 2)),
      dy: Math.abs((ring.top + ring.height / 2) - (blob.top + blob.height / 2)),
    };
  });
  expect(centers).not.toBeNull();
  expect(centers!.dx).toBeLessThanOrEqual(1);
  expect(centers!.dy).toBeLessThanOrEqual(1);

  // Check button exists and is disabled below 60 seconds with reason.
  const finishBtn = overlay.getByRole('button', { name: 'پایان و ثبت' });
  await expect(finishBtn).toBeVisible();
  await expect(finishBtn).toBeDisabled();
  await expect(overlay).toContainText('بعد از یک دقیقه می‌تونی ثبت کنی');
  await expect(overlay.getByRole('button', { name: 'افزودن +۱ دقیقه', exact: true })).toBeVisible();
  await expect(overlay.getByRole('button', { name: 'افزودن +۵ دقیقه', exact: true })).toBeVisible();

  // In-session sound chip opens the 5-option picker.
  await overlay.getByRole('button', { name: /صدای پس‌زمینه/ }).click();
  const picker = page.getByRole('dialog', { name: 'صدای تمرکز' });
  await expect(picker).toBeVisible();
  for (const label of ['خاموش', 'باران', 'قهوه‌ای', 'سفید', 'باد']) {
    await expect(picker.getByRole('button', { name: label })).toBeVisible();
  }
});

test('starts a linked single focus session directly from a pending row Play button and guards active session (C07)', async ({ page }) => {
  const snapshot = emptyBackup(1);
  const first = createStudyItem({ id: 't-1', title: 'ریاضی', scheduledDate: today, estimatedMinutes: 20, priority: 'P1' });
  const second = createStudyItem({ id: 't-2', title: 'فیزیک', scheduledDate: today, estimatedMinutes: 35, priority: 'P2' });
  const done = createStudyItem({ id: 't-3', title: 'تمام‌شده', scheduledDate: today, estimatedMinutes: 15, status: 'DONE' });
  for (const item of [first, second, done]) snapshot.studyItems[item.id] = item;

  await seed(page, snapshot, '/today');
  await expect(page.locator('[data-today-row]').filter({ hasText: 'تمام‌شده' }).getByRole('button', { name: /شروع تمرکز برای/ })).toHaveCount(0);

  const secondRow = page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'فیزیک' });
  await secondRow.getByRole('button', { name: 'شروع تمرکز برای فیزیک، ۳۵ دقیقه' }).click();

  // Bypasses launcher and starts directly with 35:00.
  await expect(page.getByRole('dialog', { name: 'شروع تمرکز' })).toHaveCount(0);
  const overlay = page.getByRole('dialog', { name: 'تمرکز', exact: true });
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText('فیزیک');
  await expect(overlay).toContainText('۳۵:۰۰');

  // Minimize, then tap Play on another task — active session must NOT be overwritten.
  await overlay.getByRole('button', { name: 'کوچک کردن' }).click();
  const firstRow = page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'ریاضی' });
  await firstRow.getByRole('button', { name: 'شروع تمرکز برای ریاضی، ۲۰ دقیقه' }).click();
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText('فیزیک');
  await expect(overlay).toContainText('یه تمرکز دیگه بازه. اول اون رو تموم کن.');
});
