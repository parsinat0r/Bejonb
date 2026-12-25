import { addDays } from '../domain/date/gregorian';
import type { InstallState } from '../data/guidance';

export interface BeforeInstallPromptEventLike extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type InstallPlatform = 'ios-safari' | 'android-chrome' | 'embedded' | 'other';

export function nextEligibleAfterLater(today: string): string {
  return addDays(today, 7);
}

export function isStandaloneWindow(): boolean {
  if (typeof window === 'undefined') return false;
  if ((navigator as unknown as { standalone?: boolean }).standalone === true) return true;
  if (typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches
    || window.matchMedia('(display-mode: fullscreen)').matches
    || window.matchMedia('(display-mode: minimal-ui)').matches
    || window.matchMedia('(display-mode: window-controls-overlay)').matches
  );
}

export function isEligibleForInstallGuide(params: {
  standalone: boolean;
  state: InstallState | null;
  legacySeen: boolean;
  today: string;
}): boolean {
  if (params.standalone) return false;
  if (params.state?.installed || params.state?.suppressed) return false;
  if (params.legacySeen && !params.state) return false;
  if (params.state?.nextEligibleDate && params.today < params.state.nextEligibleDate) return false;
  return true;
}

export function detectInstallPlatform(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): InstallPlatform {
  const lower = ua.toLowerCase();
  if (/instagram|fbav|fban|telegram|whatsapp|line\/|wv\)/.test(lower)) return 'embedded';
  if (/iphone|ipad|ipod/.test(lower) && /safari/.test(lower) && !/crios|fxios|edgios/.test(lower)) return 'ios-safari';
  if (/android/.test(lower) && /chrome/.test(lower)) return 'android-chrome';
  return 'other';
}

export function getCapturedInstallPrompt(): BeforeInstallPromptEventLike | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { __bejonbInstallEvent?: BeforeInstallPromptEventLike | null }).__bejonbInstallEvent ?? null;
}

export function clearCapturedInstallPrompt() {
  if (typeof window === 'undefined') return;
  (window as unknown as { __bejonbInstallEvent?: BeforeInstallPromptEventLike | null }).__bejonbInstallEvent = null;
}
