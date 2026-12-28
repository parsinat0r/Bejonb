import { addDays, isIsoDate, localDateTimeToEpoch } from '../domain/date/gregorian';
import type { IsoDate } from '../domain/model';

export interface IcsEvent {
  id: string;
  title: string;
  localDate: IsoDate;
  startTime: string | null;
  durationMinutes: number;
  notes?: string;
}

const encoder = new TextEncoder();

function escapeIcs(value: string): string {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll(';', '\\;')
    .replaceAll(',', '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

function foldLine(line: string): string[] {
  const chunks: string[] = [];
  let current = '';
  let bytes = 0;

  // Iterate Unicode code points so multi-byte UTF-8 and emoji surrogate pairs are never split.
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75 && current.length > 0) {
      chunks.push(current);
      // Leading continuation space counts toward the 75-octet limit of the folded line.
      current = ` ${char}`;
      bytes = 1 + size;
    } else {
      current += char;
      bytes += size;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

function formatUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

function formatIsoCompact(iso: IsoDate): string {
  return iso.replaceAll('-', '');
}

export function validIcsEvents(events: readonly IcsEvent[], timeZone: string): IcsEvent[] {
  return events.filter((event) => {
    if (!event.title.trim() || !isIsoDate(event.localDate)) return false;
    if (event.startTime === null) return true;
    if (!Number.isFinite(event.durationMinutes) || event.durationMinutes <= 0) return false;
    return localDateTimeToEpoch(event.localDate, event.startTime, timeZone) !== null;
  });
}

export function buildDayIcs(
  events: readonly IcsEvent[],
  calendarName: string,
  nowUtc: Date,
  timeZone: string,
): string {
  const stamp = formatUtcStamp(nowUtc);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bejonb//Bejonb Web//FA',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcs(calendarName)}`,
  ];

  for (const event of validIcsEvents(events, timeZone)) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:bejonb-${escapeIcs(event.id)}-${event.localDate}@bejonb.local`);
    lines.push(`DTSTAMP:${stamp}`);
    if (event.startTime === null) {
      lines.push(`DTSTART;VALUE=DATE:${formatIsoCompact(event.localDate)}`);
      lines.push(`DTEND;VALUE=DATE:${formatIsoCompact(addDays(event.localDate, 1))}`);
    } else {
      const startEpoch = localDateTimeToEpoch(event.localDate, event.startTime, timeZone)!;
      lines.push(`DTSTART:${formatUtcStamp(new Date(startEpoch))}`);
      lines.push(`DURATION:PT${Math.round(event.durationMinutes)}M`);
    }
    lines.push(`SUMMARY:${escapeIcs(event.title)}`);
    if (event.notes) lines.push(`DESCRIPTION:${escapeIcs(event.notes)}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.flatMap(foldLine).join('\r\n') + '\r\n';
}

export async function shareOrDownloadIcs(
  filename: string,
  text: string,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([text], filename, { type: 'text/calendar;charset=utf-8' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: filename });
        return 'shared';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
        // Fall through to Blob download on non-cancel share failures.
      }
    }
  }

  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return 'downloaded';
}
