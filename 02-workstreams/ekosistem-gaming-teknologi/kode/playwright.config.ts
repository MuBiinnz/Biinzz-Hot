import { defineConfig, devices } from '@playwright/test'

// Port terpisah dari dev server biasa (3000) agar test tidak bentrok dengan sesi kerja.
const PORT = Number(process.env.E2E_PORT ?? 3100)
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.e2e.ts',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    // CI menguji build production (sekaligus menjalankan migrasi saat start); lokal memakai dev.
    command: process.env.CI ? `npx next start -p ${PORT}` : `npx next dev -p ${PORT}`,
    url: `${BASE_URL}/api/sehat`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // Origin CSRF Payload = NEXT_PUBLIC_SITE_URL: samakan dengan port E2E bila tidak diisi.
    env: { NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? BASE_URL },
  },
})
