import { defineConfig, devices } from '@playwright/test';
import { guidanceStorageState } from './tests/e2e/fixtures/guidance';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    storageState: guidanceStorageState(baseURL),
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'webkit-iphone',
      use: { ...devices['iPhone 15'] },
    },
  ],
  webServer: [
    {
      command: 'pnpm preview --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: 'pnpm dev --host 127.0.0.1 --port 4174 --strictPort',
      url: 'http://127.0.0.1:4174/tests/e2e/fixtures/sheet-gestures.html',
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
