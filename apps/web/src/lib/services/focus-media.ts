import type { FocusPhase, FocusRecord } from '../domain/engine/focus-timer';
import { createAudioPlayer, type AmbientMode, type AudioElementLike, type FetchLike, type FinishBellStyle } from './audio-player';
import { createFocusNotifier, type NotificationApiLike } from './focus-notification';
import { createWakeLock, type WakeLockLike } from './wake-lock';

export type { AmbientMode, FinishBellStyle };

export interface MediaSessionLike {
  metadata: unknown;
  playbackState: MediaSessionPlaybackState;
  setActionHandler(action: MediaSessionAction, handler: MediaSessionActionHandler | null): void;
}

export interface FocusMedia {
  unlock(): Promise<void>;
  setAmbient(mode: AmbientMode): Promise<boolean>;
  playFinish(style: FinishBellStyle): Promise<boolean>;
  stopAudio(): void;
  setLockScreen(record: FocusRecord, remainingMs: number, handlers?: Partial<Record<'play' | 'pause' | 'seekforward', () => void>>): void;
  clearLockScreen(): void;
  acquireWakeLock(): Promise<void>;
  releaseWakeLock(): void;
  requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'>;
  notify(phase: FocusPhase): void;
  dispose(): void;
}

export interface FocusMediaDeps {
  fetchFn?: FetchLike;
  createAudio?: (src: string, loop: boolean) => AudioElementLike;
  soundEnabled?: () => boolean;
  wakeLock?: WakeLockLike | null;
  mediaSession?: MediaSessionLike | null;
  notification?: NotificationApiLike | null;
}

const sessionActions: MediaSessionAction[] = ['play', 'pause', 'seekforward'];

export function createFocusMedia(deps: FocusMediaDeps = {}): FocusMedia {
  const audio = createAudioPlayer({
    fetchFn: deps.fetchFn,
    createAudio: deps.createAudio,
    soundEnabled: deps.soundEnabled,
  });
  const wakeLock = createWakeLock(deps.wakeLock);
  const notifier = createFocusNotifier(deps.notification);
  const mediaSession = deps.mediaSession === undefined
    ? (typeof navigator !== 'undefined' && 'mediaSession' in navigator ? navigator.mediaSession : undefined)
    : deps.mediaSession;

  function clearHandlers() {
    if (!mediaSession) return;
    for (const action of sessionActions) {
      try { mediaSession.setActionHandler(action, null); } catch { /* Unsupported action. */ }
    }
  }

  function clearLockScreen() {
    if (!mediaSession) return;
    clearHandlers();
    mediaSession.metadata = null;
    mediaSession.playbackState = 'none';
  }

  return {
    unlock: audio.unlock,
    setAmbient: audio.setAmbient,
    playFinish: audio.playFinish,
    stopAudio: audio.stop,
    setLockScreen(record, _remainingMs, handlers) {
      if (!mediaSession) return;
      clearHandlers();
      const artist = record.phase === 'WORK' ? 'تمرکز' : record.phase === 'SHORT_BREAK' ? 'استراحت کوتاه' : 'استراحت بلند';
      if (typeof MediaMetadata !== 'undefined') {
        mediaSession.metadata = new MediaMetadata({ title: record.title, artist });
      } else {
        mediaSession.metadata = { title: record.title, artist };
      }
      mediaSession.playbackState = record.anchor.kind === 'paused' ? 'paused' : 'playing';
      if (handlers?.play) try { mediaSession.setActionHandler('play', handlers.play); } catch { /* noop */ }
      if (handlers?.pause) try { mediaSession.setActionHandler('pause', handlers.pause); } catch { /* noop */ }
      if (handlers?.seekforward) try { mediaSession.setActionHandler('seekforward', handlers.seekforward); } catch { /* noop */ }
    },
    clearLockScreen,
    acquireWakeLock: wakeLock.acquire,
    releaseWakeLock: wakeLock.release,
    requestNotificationPermission: notifier.requestPermission,
    notify: notifier.notify,
    dispose() {
      audio.dispose();
      wakeLock.release();
      clearLockScreen();
    },
  };
}
