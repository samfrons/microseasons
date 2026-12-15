import { defineConfig, devices } from '@playwright/test';
import base from '../playwright.config';

/** Runs the sign-in and calendar-maker checks, in one browser, against a server that is already running. */
export default defineConfig({
  ...base,
  testDir: '.',
  testMatch: ['sign-in.spec.ts', 'make-calendar.spec.ts', 'rewrite-calendar.spec.ts'],
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { ...base.use, baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3101' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        // Set CHROMIUM_PATH to use a browser other than the one Playwright installed.
        launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
      },
    },
  ],
  webServer: undefined,
});
