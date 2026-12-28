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

const installedModes = ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'];

export function isStandaloneWindow(): boolean {
  if (typeof window === 'undefined') return false;
  return (navigator as Navigator & { standalone?: boolean }).standalone === true
    || installedModes.some((mode) => window.matchMedia?.(`(display-mode: ${mode})`).matches);
}

export function hasInstallConfirmation(): boolean {
  return (window as Window & { __bejonbInstalled?: boolean }).__bejonbInstalled === true;
}

export function canOfferInstallGuide(): boolean {
  return window.self === window.top
    && window.matchMedia('(display-mode: browser)').matches
    && !isStandaloneWindow()
    && !hasInstallConfirmation();
}

export function watchInstallWindow(check: () => void): () => void {
  const modes = [...installedModes, 'browser'].map((mode) => window.matchMedia(`(display-mode: ${mode})`));
  for (const mode of modes) mode.addEventListener('change', check);
  window.addEventListener('pageshow', check);
  window.addEventListener('appinstalled', check);
  document.addEventListener('visibilitychange', check);
  check();
  return () => {
    for (const mode of modes) mode.removeEventListener('change', check);
    window.removeEventListener('pageshow', check);
    window.removeEventListener('appinstalled', check);
    document.removeEventListener('visibilitychange', check);
  };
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
