import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests load the built extension (run `npm run build` first) into
 * Chromium and serve sanitized fixtures at www.facebook.com through request
 * routing. They never contact the real Facebook.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '*.spec.ts',
  fullyParallel: true,
  workers: 5,
  timeout: 30_000,
  // Every page is local, so an action that waits longer than this has the wrong locator.
  use: { actionTimeout: 5000 },
  reporter: [['list']],
});
