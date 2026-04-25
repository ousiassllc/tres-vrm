import { defineConfig, devices } from '@playwright/test';

const SPA_PORT = Number(process.env.PLAYGROUND_PORT ?? 5173);

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${SPA_PORT}`,
    trace: 'retain-on-failure',
    video: 'off',
    headless: true,
  },
  projects: [
    {
      name: 'spa',
      testMatch: /smoke\.spec\.ts$/,
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: `bun run --filter ./examples/spa dev -- --port ${SPA_PORT} --strictPort`,
      url: `http://127.0.0.1:${SPA_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
