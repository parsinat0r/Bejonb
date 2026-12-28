import type { IsoDate } from '../domain/model';

export function backupFilename(localDate: IsoDate): string {
  return `bejonb-backup-${localDate}.json`;
}

export async function shareOrDownloadBackup(blob: Blob, localDate: IsoDate): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const filename = backupFilename(localDate);
  const file = new File([blob], filename, { type: 'application/json' });
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'پشتیبان بجنب' });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
