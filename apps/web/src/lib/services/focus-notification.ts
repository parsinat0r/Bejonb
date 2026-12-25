import type { FocusPhase } from '../domain/engine/focus-timer';
import { showNotification, type NotificationDeps } from './notifications';

export interface NotificationApiLike {
  permission: NotificationPermission;
  requestPermission(): Promise<NotificationPermission>;
}

const phaseMessages: Record<FocusPhase, { title: string; body: string }> = {
  WORK: { title: 'بخش تمرکز تمام شد', body: 'می‌توانی وارد استراحت شوی (وقتی بجنب باز است).' },
  SHORT_BREAK: { title: 'استراحت کوتاه تمام شد', body: 'آماده شروع دور بعدی تمرکز هستی؟' },
  LONG_BREAK: { title: 'استراحت بلند تمام شد', body: 'دور جدید پومودورو آماده شروع است.' },
};

export function createFocusNotifier(notification?: NotificationApiLike | null) {
  const api = notification === undefined
    ? (typeof Notification !== 'undefined' ? Notification : undefined)
    : notification;

  return {
    async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
      if (!api || typeof api.requestPermission !== 'function') return 'unsupported';
      try {
        return await api.requestPermission();
      } catch {
        return api.permission ?? 'denied';
      }
    },
    notify(phase: FocusPhase, deps?: NotificationDeps) {
      if (!api || api.permission !== 'granted') return;
      const copy = phaseMessages[phase];
      void showNotification(copy.title, { body: copy.body }, { ...deps, permission: api.permission });
    },
  };
}
