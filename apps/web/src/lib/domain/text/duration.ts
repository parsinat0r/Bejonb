import { toPersianDigits } from './digits';

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.trunc(minutes));
  if (safe < 60) return `${toPersianDigits(safe)} دقیقه`;

  const hours = `${toPersianDigits(Math.trunc(safe / 60))} ساعت`;
  const remainder = safe % 60;
  return remainder === 0 ? hours : `${hours} و ${toPersianDigits(remainder)} دقیقه`;
}
