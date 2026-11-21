import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const python = path.resolve(
  '../backend/.venv',
  process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python',
);
const apiPort = 18000;
const webPort = 15173;
const baseURL = `http://127.0.0.1:${webPort}`;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  // Native-zoom checks launch an additional full Chromium window. Bound local
  // process/disk contention while retaining every assertion and timeout.
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobile',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' },
    },
  ],
  webServer: [
    {
      command: `"${python}" -m uvicorn tests.browser_server:make_app --factory --host 127.0.0.1 --port ${apiPort}`,
      env: { DIS_OS_WEB_ORIGIN: baseURL },
      cwd: '../backend',
      url: `http://127.0.0.1:${apiPort}/api/health`,
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev',
      env: {
        DIS_OS_API_PORT: String(apiPort),
        DIS_OS_WEB_PORT: String(webPort),
      },
      url: baseURL,
      reuseExistingServer: false,
    },
  ],
});
