import { expect, it } from 'vitest';
import { draftFromText, overrideField, syncDraft, type DraftOverride } from '../../src/lib/domain/task-draft';

const today = '2026-12-24';
const selected = '2026-12-26';

it('extracts all supplied fields, including hourly recurrence', () => {
  expect(draftFromText('فردا ساعت ۷ صبح شیمی ۴۵ دقیقه فوری هر ۶ ساعت', today, selected))
    .toMatchObject({
      title: 'شیمی', scheduledDate: '2026-12-25', scheduledTime: '07:00',
      estimatedMinutes: 45, priority: 'P1', recurrence: { type: 'DAILY', intervalHours: 6 },
    });
});

it('defaults an ordinary title to the selected date and one-off defaults', () => {
  expect(draftFromText('مرور فصل ۲', today, selected)).toMatchObject({
    title: 'مرور فصل ۲', scheduledDate: selected, scheduledTime: null,
    estimatedMinutes: 25, priority: 'P4', recurrence: null,
  });
});

it('refreshes untouched fields and preserves a manual duration across text changes', () => {
  const initial = draftFromText('فردا شیمی ۴۵ دقیقه', today, selected);
  const corrected = overrideField(initial, { field: 'duration', value: 55 });
  expect(syncDraft(corrected, 'پس فردا زیست ۳۰ دقیقه', today, selected))
    .toMatchObject({ title: 'زیست', scheduledDate: selected, estimatedMinutes: 55, overridden: new Set(['duration']) });
});

it('keeps an explicit clear-date override until its suggestion is reapplied', () => {
  const initial = draftFromText('فردا شیمی', today, selected);
  const corrected = overrideField(initial, { field: 'date', value: null });
  const result = syncDraft(corrected, 'فردا زیست', today, selected);
  expect(result).toMatchObject({ scheduledDate: null });
  expect(syncDraft({ ...result, overridden: new Set() }, result.text, today, selected))
    .toMatchObject({ scheduledDate: '2026-12-25' });
});

it('retains a manually selected priority even if the title is emptied', () => {
  const initial = draftFromText('وظیفه فوری', today, selected);
  const corrected = overrideField(initial, { field: 'priority', value: 'P2' });
  expect(syncDraft(corrected, ' ', today, selected))
    .toMatchObject({ title: '', priority: 'P2' });
});

it('keeps a null time and recurrence through subsequent matching text', () => {
  const initial = draftFromText('شیمی هر روز ساعت ۷ صبح', today, selected);
  const noTime = overrideField(initial, { field: 'time', value: null });
  const once = overrideField(noTime, { field: 'recurrence', value: null });
  expect(syncDraft(once, 'زیست هر هفته ساعت ۸ صبح', today, selected))
    .toMatchObject({ scheduledTime: null, recurrence: null, overridden: new Set(['time', 'recurrence']) });
});

if (false) {
  // @ts-expect-error A duration override accepts minutes, never a priority.
  const mismatch: DraftOverride = { field: 'duration', value: 'P1' };
  void mismatch;
}
