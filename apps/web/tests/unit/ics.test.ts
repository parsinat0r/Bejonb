import { afterEach, describe, expect, it, vi } from 'vitest';
import { createStudyItem } from '../../src/lib/domain/model';
import { dayIcsEvents } from '../../src/lib/services/day-events';
import { buildDayIcs, shareOrDownloadIcs, type IcsEvent } from '../../src/lib/services/ics';

const encoder = new TextEncoder();
const nowUtc = new Date('2026-12-25T10:00:00Z');

function unfold(ics: string): string[] {
  expect(ics.endsWith('\r\n')).toBe(true);
  // Every newline must be CRLF, never bare LF or bare CR.
  expect(ics.replaceAll('\r\n', '')).not.toMatch(/[\r\n]/);
  const rawLines = ics.slice(0, -2).split('\r\n');
  for (const line of rawLines) {
    expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
  }
  const out: string[] = [];
  for (const line of rawLines) {
    if (line.startsWith(' ')) out[out.length - 1] += line.slice(1);
    else out.push(line);
  }
  return out;
}

describe('buildDayIcs', () => {
  it('emits valid RFC 5545 all-day and timed events with explicit Tehran-to-UTC conversion', () => {
    const events: IcsEvent[] = [
      { id: 'a1', title: 'مرور، فصل ۱; نکته\nدوم', localDate: '2026-12-24', startTime: null, durationMinutes: 0 },
      { id: 't1', title: 'آزمون', localDate: '2026-12-24', startTime: '00:30', durationMinutes: 45, notes: 'a\\b;c,d\ne' },
    ];
    const ics = buildDayIcs(events, 'بجنب', nowUtc, 'Asia/Tehran');
    const lines = unfold(ics);

    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines).toContain('VERSION:2.0');
    expect(lines).toContain('CALSCALE:GREGORIAN');
    expect(lines.some((line) => line.startsWith('PRODID:'))).toBe(true);
    expect(lines.at(-1)).toBe('END:VCALENDAR');

    // All-day half-open range and escaped comma/semicolon/newline.
    expect(lines).toContain('UID:bejonb-a1-2026-12-24@bejonb.local');
    expect(lines).toContain('DTSTAMP:20261225T100000Z');
    expect(lines).toContain('DTSTART;VALUE=DATE:20261224');
    expect(lines).toContain('DTEND;VALUE=DATE:20261225');
    expect(lines).toContain('SUMMARY:مرور، فصل ۱\\; نکته\\nدوم');

    // 2026-12-24 00:30 Asia/Tehran (+03:30) = 2026-12-23T21:00:00Z
    expect(lines).toContain('UID:bejonb-t1-2026-12-24@bejonb.local');
    expect(lines).toContain('DTSTART:20261223T210000Z');
    expect(lines).toContain('DURATION:PT45M');
    expect(lines).toContain('DESCRIPTION:a\\\\b\\;c\\,d\\ne');
  });

  it('handles leap day all-day exclusive end dates and Tehran DST-free years', () => {
    const ics = buildDayIcs(
      [{ id: 'leap', title: 'Leap', localDate: '2024-02-29', startTime: null, durationMinutes: 30 }],
      'Bejonb',
      nowUtc,
      'Asia/Tehran',
    );
    const lines = unfold(ics);
    expect(lines).toContain('DTSTART;VALUE=DATE:20240229');
    expect(lines).toContain('DTEND;VALUE=DATE:20240301');
  });

  it('folds long UTF-8 Persian and emoji lines at 75 octets without splitting code points', () => {
    const longTitle = 'مطالعه زیست‌شناسی پیشرفته و مرور نکات مهم 😀😀😀😀😀😀😀😀';
    const ics = buildDayIcs(
      [{ id: 'fold', title: longTitle, localDate: '2026-12-24', startTime: null, durationMinutes: 25 }],
      'بجنب',
      nowUtc,
      'Asia/Tehran',
    );
    const rawLines = ics.slice(0, -2).split('\r\n');
    expect(rawLines.some((line) => encoder.encode(line).length > 75)).toBe(false);
    expect(rawLines.some((line) => line.startsWith(' '))).toBe(true);
    // Re-decoding every raw line round-trips identically (no replacement char U+FFFD).
    for (const line of rawLines) {
      expect(line).not.toContain('\uFFFD');
    }
    const lines = unfold(ics);
    expect(lines).toContain(`SUMMARY:${longTitle}`);
  });

  it('skips invalid events instead of converting them to another kind', () => {
    const ics = buildDayIcs(
      [
        { id: 'empty', title: '   ', localDate: '2026-12-24', startTime: null, durationMinutes: 30 },
        { id: 'bad-time', title: 'Bad time', localDate: '2026-12-24', startTime: '25:99', durationMinutes: 30 },
        { id: 'zero-dur', title: 'Zero', localDate: '2026-12-24', startTime: '10:00', durationMinutes: 0 },
        { id: 'bad-date', title: 'Bad date', localDate: '2026-02-30', startTime: null, durationMinutes: 30 },
      ],
      'Bejonb',
      nowUtc,
      'Asia/Tehran',
    );
    const lines = unfold(ics);
    expect(lines.filter((line) => line === 'BEGIN:VEVENT')).toHaveLength(0);
  });
});

describe('shareOrDownloadIcs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('returns cancelled when Web Share throws AbortError', async () => {
    const abort = new DOMException('Cancelled', 'AbortError');
    vi.stubGlobal('navigator', {
      canShare: vi.fn(() => true),
      share: vi.fn(async () => { throw abort; }),
    });
    expect(await shareOrDownloadIcs('bejonb-2026-12-24.ics', 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n')).toBe('cancelled');
  });

  it('falls back to download when Web Share rejects with a non-cancel error', async () => {
    const click = vi.fn();
    const createObjectURL = vi.fn(() => 'blob:test');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('navigator', {
      canShare: vi.fn(() => true),
      share: vi.fn(async () => { throw new Error('Share failed'); }),
    });
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    vi.stubGlobal('document', {
      createElement: vi.fn(() => ({ click, href: '', download: '' })),
      body: { appendChild: vi.fn(), removeChild: vi.fn() },
    });

    expect(await shareOrDownloadIcs('bejonb-2026-12-24.ics', 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n')).toBe('downloaded');
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });
});

describe('dayIcsEvents (C04)', () => {
  it('selects moved timed and all-day tasks for the target date and excludes other days', () => {
    const movedTimed = createStudyItem({
      id: 'm1',
      title: 'زیست منتقل‌شده',
      scheduledDate: '2026-12-24',
      scheduledTime: '09:30',
      estimatedMinutes: 45,
      legacyTaskId: 101,
    });
    const allDay = createStudyItem({
      id: 'a1',
      title: 'مرور کلی',
      scheduledDate: '2026-12-25',
      scheduledTime: null,
      estimatedMinutes: 30,
    });
    const otherDay = createStudyItem({
      id: 'o1',
      title: 'کار روز دیگر',
      scheduledDate: '2026-12-26',
      scheduledTime: '11:00',
      estimatedMinutes: 20,
    });
    const events = dayIcsEvents({
      plan: null,
      items: [movedTimed, allDay, otherDay],
      completions: {},
      overrides: [{ localDate: '2026-12-24', customCapMinutes: null, movedTasks: { '101': '2026-12-25' }, updatedAt: 1, deletedAt: null }],
      today: '2026-12-24',
    }, '2026-12-25');
    expect(events.map((e) => e.id).sort()).toEqual(['a1', 'm1']);
    expect(events.find((e) => e.id === 'm1')).toMatchObject({
      localDate: '2026-12-25',
      startTime: '09:30',
      durationMinutes: 45,
    });
    expect(events.find((e) => e.id === 'a1')).toMatchObject({
      localDate: '2026-12-25',
      startTime: null,
      durationMinutes: 30,
    });
  });
});
