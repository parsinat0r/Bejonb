import { setCalmMotion } from '../motion/motion-tokens';
import { applyTheme } from '../theme/apply-theme';
import type { Scheme } from '../theme/theme-contract';
import type { WebPreferences } from './preferences';

function resolveScheme(mode: WebPreferences['darkMode']): Scheme {
  if (mode === 'light' || mode === 'dark') return mode;
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function effectiveScheme(mode: WebPreferences['darkMode']): Scheme {
  return resolveScheme(mode);
}

export function applyPreferences(p: WebPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const scheme = resolveScheme(p.darkMode);
  applyTheme(root, {
    accent: p.accentPreset,
    scheme,
    oledBlack: p.oledBlack,
  });
  root.style.colorScheme = scheme;
  root.dataset.calmMotion = String(p.calmMotion);
  setCalmMotion(p.calmMotion);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.content = scheme === 'dark' ? (p.oledBlack ? '#000000' : '#0f121a') : '#fbf8f7';
  }
}

export function watchPreferences(read: () => WebPreferences): () => void {
  const media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
  const reduceMedia = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const sync = () => applyPreferences(read());
  const onMedia = () => {
    if (read().darkMode === 'system') sync();
  };
  const onReduce = () => {
    if (reduceMedia?.matches && typeof document.getAnimations === 'function') {
      for (const anim of document.getAnimations()) anim.finish();
    }
  };
  const stopEffect = $effect.root(() => {
    $effect(sync);
  });
  media?.addEventListener('change', onMedia);
  reduceMedia?.addEventListener('change', onReduce);
  return () => {
    stopEffect();
    media?.removeEventListener('change', onMedia);
    reduceMedia?.removeEventListener('change', onReduce);
  };
}
