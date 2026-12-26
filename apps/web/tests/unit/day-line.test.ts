import { describe, expect, it } from 'vitest';
import { dayLine, greetingForHour } from '../../src/routes/today/day-line';

describe('greetingForHour (C08)', () => {
  it.each([
    [4, 'شب بخیر'],
    [5, 'صبح بخیر'],
    [11, 'صبح بخیر'],
    [12, 'ظهر بخیر'],
    [16, 'ظهر بخیر'],
    [17, 'عصر بخیر'],
    [19, 'عصر بخیر'],
    [20, 'شب بخیر'],
  ])('maps hour %i to %s', (hour, expected) => {
    expect(greetingForHour(hour)).toBe(expected);
  });
});

describe('dayLine (C08)', () => {
  it('covers empty, all-done, light, normal, over-cap, overdue, away, and filtered states', () => {
    expect(dayLine({ isToday: true, hour: 9, pendingP1: 0, pendingOther: 0, totalRows: 0, plannedMinutes: 0, capMinutes: 240, overdueCount: 0 }))
      .toBe('صبح بخیر، امروز هنوز چیزی توی برنامه‌ت نیست.');

    expect(dayLine({ isToday: true, hour: 13, pendingP1: 0, pendingOther: 0, totalRows: 2, plannedMinutes: 0, capMinutes: 240, overdueCount: 0 }))
      .toBe('ظهر بخیر، همهٔ وظایف امروز رو انجام دادی. خسته نباشی!');

    expect(dayLine({ isToday: true, hour: 18, pendingP1: 1, pendingOther: 1, totalRows: 2, plannedMinutes: 50, capMinutes: 240, overdueCount: 0 }))
      .toBe('عصر بخیر، امروز سبکه. فقط ۱ وظیفهٔ ضروری و ۱ وظیفهٔ دیگه مونده.');

    expect(dayLine({ isToday: true, hour: 21, pendingP1: 0, pendingOther: 3, totalRows: 3, plannedMinutes: 90, capMinutes: 240, overdueCount: 2 }))
      .toBe('شب بخیر، امروز ۳ وظیفه داری. ۲ وظیفه هم از قبل مونده.');

    expect(dayLine({ isToday: true, hour: 9, pendingP1: 2, pendingOther: 0, totalRows: 2, plannedMinutes: 150, capMinutes: 120, overdueCount: 0 }))
      .toBe('صبح بخیر، امروز ۲ وظیفهٔ ضروری داری. ۳۰ دقیقه بیشتر از وقتی که کنار گذاشتی.');

    expect(dayLine({ isToday: false, hour: 9, pendingP1: 0, pendingOther: 0, totalRows: 0, plannedMinutes: 0, capMinutes: 240, overdueCount: 3 }))
      .toBe('برای این روز چیزی نچیدی.');

    expect(dayLine({ isToday: false, hour: 9, pendingP1: 0, pendingOther: 0, totalRows: 1, plannedMinutes: 0, capMinutes: 240, overdueCount: 3 }))
      .toBe('همهٔ وظایف این روز رو انجام دادی.');

    expect(dayLine({ isToday: false, hour: 9, pendingP1: 1, pendingOther: 2, totalRows: 3, plannedMinutes: 90, capMinutes: 240, overdueCount: 3 }))
      .toBe('برای این روز ۱ وظیفهٔ ضروری و ۲ وظیفهٔ دیگه مونده.');

    expect(dayLine({ isToday: true, hour: 9, pendingP1: 1, pendingOther: 2, totalRows: 3, plannedMinutes: 90, capMinutes: 240, overdueCount: 2, groupName: 'زیست', visiblePending: 1, visibleTotal: 1 }))
      .toBe('در زیست، ۱ وظیفه مونده.');

    expect(dayLine({ isToday: true, hour: 9, pendingP1: 1, pendingOther: 2, totalRows: 3, plannedMinutes: 90, capMinutes: 240, overdueCount: 2, shield: true, visiblePending: 1, visibleTotal: 1 }))
      .toBe('۱ وظیفهٔ ضروری مونده.');

    expect(dayLine({ isToday: true, hour: 9, pendingP1: 1, pendingOther: 2, totalRows: 3, plannedMinutes: 90, capMinutes: 240, overdueCount: 2, groupName: 'زیست', shield: true, visiblePending: 1, visibleTotal: 1 }))
      .toBe('در زیست، ۱ وظیفهٔ ضروری مونده.');

    expect(dayLine({ isToday: true, hour: 9, pendingP1: 1, pendingOther: 2, totalRows: 3, plannedMinutes: 90, capMinutes: 240, overdueCount: 0, groupName: 'فیزیک', visiblePending: 0, visibleTotal: 0 }))
      .toBe('با این فیلتر وظیفه‌ای نمی‌بینی.');

    expect(dayLine({ isToday: true, hour: 9, pendingP1: 1, pendingOther: 2, totalRows: 3, plannedMinutes: 90, capMinutes: 240, overdueCount: 0, groupName: 'زیست', visiblePending: 0, visibleTotal: 2 }))
      .toBe('وظایف این فهرست رو انجام دادی.');
  });
});
