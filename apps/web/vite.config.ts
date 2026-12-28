import { defineConfig } from 'vitest/config';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import { pwaManifest } from './src/lib/services/manifest';

export default defineConfig({
  plugins: [
    svelte({ preprocess: vitePreprocess() }),
    VitePWA({
      registerType: 'prompt',
      // The app registers the worker itself after first paint (src/lib/services/pwa.ts),
      // so no script is injected into index.html and registration never races the shell.
      injectRegister: false,
      includeAssets: ['focus-media.json'],
      manifest: pwaManifest,
      workbox: {
        // Manifest icons and manifest.webmanifest are added by VitePWA itself
        // (includeManifestIcons); keep png/webmanifest out of the glob to avoid
        // duplicate precache entries.
        globPatterns: ['**/*.{js,css,html,webp,woff2,ico,svg}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
        runtimeCaching: [
          {
            // Audio is never imported by JS; it is fetched on first play and cached lazily.
            urlPattern: /\/audio\/.*\.(?:mp3|m4a|aac|ogg|wav|opus)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'bejonb-audio-v1',
              expiration: { maxEntries: 32, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Future remote/generated review imagery is fetched on demand, never precached.
            urlPattern: /\/images\/.*\.(?:png|jpe?g|webp|avif|gif)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'bejonb-images-v1',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    manifest: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/src/routes/Today.svelte')) return 'Today';
        },
      },
    },
  },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
