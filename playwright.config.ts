import { defineConfig, devices } from '@playwright/test';

// KEEP_URL=https://the-keep-museum.amplify.app npm run test:e2e checks a deployed site instead.
const site = process.env.KEEP_URL?.replace(/\/$/, '');

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: site ?? 'http://127.0.0.1:4173',
    channel: 'chrome',
    headless: true,
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] },
    permissions: ['microphone']
  },
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } }],
  // The built site plus the real shelf server, with an in-memory store instead of S3.
  webServer: site ? undefined : [
    { command: 'npm run preview', url: 'http://127.0.0.1:4173', reuseExistingServer: false, timeout: 120_000 },
    { command: 'npm run shelf', port: 4174, reuseExistingServer: false, timeout: 30_000 }
  ]
});
