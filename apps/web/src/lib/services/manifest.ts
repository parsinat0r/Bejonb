import tokens from '../theme/tokens.generated.json';

/**
 * Single source of truth for the installable manifest. VitePWA consumes this
 * object in vite.config.ts; tests assert it directly without a build step.
 * Colours come from the generated Bejonb brand tokens (never hand-typed).
 */
export interface PwaIcon {
  src: string;
  sizes: string;
  type: string;
  purpose?: 'any' | 'maskable' | 'monochrome';
}

export interface PwaShortcut {
  name: string;
  short_name?: string;
  description?: string;
  url: string;
  icons?: PwaIcon[];
}

export interface PwaManifest {
  id: string;
  name: string;
  short_name: string;
  description: string;
  lang: string;
  dir: 'ltr' | 'rtl';
  display: 'standalone' | 'fullscreen' | 'minimal-ui' | 'browser';
  orientation: 'portrait' | 'any' | 'landscape';
  start_url: string;
  scope: string;
  theme_color: string;
  background_color: string;
  icons: PwaIcon[];
  shortcuts: PwaShortcut[];
}

const bejonb = tokens.presets.bejonb;
const shortcutIcon: PwaIcon = {
  src: '/icons/icon-192.png',
  sizes: '192x192',
  type: 'image/png',
  purpose: 'any',
};

export const pwaManifest: PwaManifest = {
  id: '/',
  name: 'Bejonb',
  short_name: 'Bejonb',
  description: 'برنامه‌ریزی روزانه، تمرکز و مرور — بجنب',
  lang: 'fa',
  dir: 'rtl',
  display: 'standalone',
  orientation: 'portrait',
  start_url: '/today',
  scope: '/',
  // Status/navigation chrome uses the dark Bejonb surface; the splash uses the
  // light paper background so the first frame matches index.html.
  theme_color: bejonb.dark.background,
  background_color: bejonb.light.background,
  icons: [
    { src: '/icons/icon-180.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    {
      src: '/icons/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
  shortcuts: [
    {
      name: 'امروز',
      short_name: 'امروز',
      description: 'فهرست کارهای امروز',
      url: '/today',
      icons: [shortcutIcon],
    },
    {
      name: 'مرور برنامه',
      short_name: 'مرور برنامه',
      description: 'مرور برنامه و کارهای عقب‌افتاده',
      url: '/plan',
      icons: [shortcutIcon],
    },
  ],
};
