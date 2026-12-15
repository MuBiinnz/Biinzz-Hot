import { expect, test } from '@playwright/test'

import { siapkanData } from './data'

let siap = false

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  siap = await siapkanData(api)
  await api.dispose()
})

test('beranda: satu H1, CTA menuju halaman yang ada, tanpa overflow', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1')).toHaveCount(1)
  await page.getByRole('link', { name: 'Baca berita' }).click()
  await expect(page).toHaveURL(/\/berita$/)
  await page.goto('/')
  const meluap = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(meluap).toBe(false)
})

test('beranda menampilkan berita terbaru dan layanan dari CMS', async ({ page }) => {
  test.skip(!siap, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  await page.goto('/')
  const berita = page.getByRole('region', { name: 'Berita terbaru' })
  await expect(berita.getByRole('link', { name: 'E2E artikel terbit' })).toBeVisible()
  const layanan = page.getByRole('region', { name: 'Layanan kami' })
  await expect(layanan.getByRole('link', { name: 'E2E Layanan' })).toBeVisible()
})
