export interface NotificationDeps {
  permission?: NotificationPermission | 'unsupported';
  getRegistration?: () => Promise<{ showNotification?: (title: string, options?: NotificationOptions) => Promise<void> } | undefined>;
  NotificationCtor?: new (title: string, options?: NotificationOptions) => unknown;
}

export function notificationStatus(): NotificationPermission | 'unsupported' {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof Notification === 'undefined' || typeof Notification.requestPermission !== 'function') {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return notificationStatus();
  }
}

// Shared live notification adapter for focus, review, and task reminders. Never prompts.
export async function showNotification(
  title: string,
  options: NotificationOptions = {},
  deps: NotificationDeps = {},
): Promise<boolean> {
  const permission = deps.permission ?? (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  if (permission !== 'granted') return false;

  const getReg = deps.getRegistration ?? (
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? () => navigator.serviceWorker.getRegistration()
      : undefined
  );
  if (getReg) {
    try {
      const reg = await getReg();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    } catch {
      // Fall through to constructor fallback.
    }
  }

  const Ctor = deps.NotificationCtor ?? (typeof Notification !== 'undefined' ? Notification : undefined);
  if (typeof Ctor === 'function') {
    try {
      new Ctor(title, options);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
