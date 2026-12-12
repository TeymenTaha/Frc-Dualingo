import { defineConfig, devices } from '@playwright/test';

const API_PORT = 3100;
const WEB_PORT = 5174;
const WEB_ORIGIN = `http://localhost:${WEB_PORT}`;

/**
 * End-to-end tests: a dedicated API (own database, fixture content) and Vite dev server on
 * ports that do not clash with the normal development servers.
 */
export default defineConfig({
  testDir: './e2e',
  // Tests share one database and register their own users; run them one by one for clear output.
  workers: 1,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? 'line' : 'list',
  use: {
    baseURL: WEB_ORIGIN,
    locale: 'en-US',
    timezoneId: 'Europe/Istanbul',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'dark', use: { ...devices['Desktop Chrome'], colorScheme: 'dark' } },
  ],
  webServer: [
    {
      command: 'node e2e/startApi.ts',
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { E2E_API_PORT: String(API_PORT), E2E_WEB_ORIGIN: WEB_ORIGIN },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      // --bypass-lock: the normal dev server may already be running on 5173 for the same project.
      command: `npm run dev --workspace=@frc/web -- --port ${WEB_PORT} --strictPort --bypass-lock`,
      url: WEB_ORIGIN,
      env: { API_PROXY_TARGET: `http://127.0.0.1:${API_PORT}` },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
