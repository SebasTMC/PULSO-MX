import { defineConfig } from '@playwright/test'
const port = Number(process.env.PORT || 4173)
const url = 'http://127.0.0.1:' + port + (process.env.BASE_PATH || '/')
export default defineConfig({
  testDir: 'tests',
  timeout: 60000,
  workers: 1,
  expect: { timeout: 15000 },
  reporter: 'list',
  webServer: { command: 'python ../scripts/serve.py', url, timeout: 20000, reuseExistingServer: false },
  use: {
    baseURL: url,
    viewport: { width: 1440, height: 960 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
})
