import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

const origin = 'http://127.0.0.1:4173';
if (!existsSync('public/wasm/optimizer_bg.wasm')) {
  throw new Error('Run npm run build:wasm before browser tests.');
}

export default defineConfig({
  testDir: './tests/browser',
  // Tests switch the served build for a shared test origin.
  workers: 1,
  use: { baseURL: origin, trace: 'retain-on-failure' },
  webServer: { command: 'node scripts/browser-server.mjs', url: origin + '/nutrition-app/' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: process.env.NUTRITION_MAC_CHROME === '1' ? 'chrome' : undefined,
      },
    },
    { name: 'webkit-mobile', use: { ...devices['iPhone 16'], defaultBrowserType: 'webkit' } },
  ],
});
