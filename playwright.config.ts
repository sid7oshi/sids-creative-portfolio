import { defineConfig, devices } from '@playwright/test';
// CHROME_PATH lets you reuse a browser you already have instead of downloading one.
const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4399', launchOptions },
  webServer: { command: 'node tests/serve.mjs 4399', url: 'http://127.0.0.1:4399/', reuseExistingServer: false },
  // Safari's engine and Firefox run on GitHub, where they are installed for every push. Set ALL_BROWSERS=1 to run them here.
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'laptop', use: { viewport: { width: 1280, height: 640 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], browserName: 'chromium' } },
    { name: 'small phone', use: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true } },
    ...(process.env.CI || process.env.ALL_BROWSERS ? [
      { name: 'iPhone', use: { ...devices['iPhone 15'], launchOptions: {} } },
      { name: 'Mac Safari', use: { ...devices['Desktop Safari'], launchOptions: {} } },
      { name: 'Firefox', use: { ...devices['Desktop Firefox'], launchOptions: {} } },
    ] : []),
  ],
});
