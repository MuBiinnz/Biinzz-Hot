import { expect, test } from '@playwright/test'

test.describe('smoke publik', () => {
  test('beranda terbuka dengan bahasa Indonesia, judul, dan request ID', async ({ page }) => {
    const res = await page.goto('/')
    expect(res?.status()).toBe(200)
    expect(res?.headers()['x-request-id']).toBeTruthy()
    await expect(page).toHaveTitle(/BiinzzHot/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'id')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('URL yang tidak ada memakai halaman 404 situs dan bisa kembali ke beranda', async ({
    page,
  }) => {
    const res = await page.goto('/halaman-yang-tidak-ada')
    expect(res?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible()
    await page.getByRole('link', { name: 'Kembali ke beranda' }).click()
    await expect(page).toHaveURL(/\/$/)
  })

  test('beranda tanpa error konsol; ikon situs tersedia', async ({ page }) => {
    const galat: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') galat.push(m.text())
    })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const ikon = await page.locator('link[rel="icon"]').first().getAttribute('href')
    expect(ikon).toBeTruthy()
    expect((await page.request.get(ikon!)).status()).toBe(200)
    expect(galat).toEqual([])
  })

  test('tidak ada overflow horizontal di beranda', async ({ page }) => {
    await page.goto('/')
    const meluap = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(meluap).toBe(false)
  })
})

test.describe('smoke sistem', () => {
  test('health check melaporkan database sehat', async ({ request }) => {
    const res = await request.get('/api/sehat')
    expect(res.status()).toBe(200)
    expect(await res.json()).toEqual({ ok: true, db: 'ok' })
  })

  test('panel admin terbuka dan meminta kredensial', async ({ page }) => {
    // Admin dikompilasi lambat di mode dev dan langsung me-redirect ke login atau
    // create-first-user, jadi tunggu form-nya, bukan event "load" halaman pertama.
    test.setTimeout(120_000)
    await page.goto('/admin', { waitUntil: 'commit' })
    await expect(page).toHaveURL(/\/admin\/(login|create-first-user)/, { timeout: 90_000 })
    await expect(page.locator('input[name="email"]')).toBeVisible({ timeout: 30_000 })
  })
})
