import { expect, test } from '@playwright/test'

import { siapkanData } from './data'

let siap = false

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  siap = await siapkanData(api)
  await api.dispose()
})

test('/layanan dan /portofolio selalu terbuka (ada isi atau state kosong)', async ({ page }) => {
  expect((await page.goto('/layanan'))?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: 'Layanan' })).toBeVisible()
  expect((await page.goto('/portofolio'))?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: 'Portofolio' })).toBeVisible()
})

test.describe('dengan data', () => {
  test.beforeEach(() => {
    test.skip(!siap, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  })

  test('layanan terbit tampil dan detailnya terbuka', async ({ page }) => {
    await page.goto('/layanan')
    await page.getByRole('link', { name: 'E2E Layanan' }).click()
    await expect(page).toHaveURL(/\/layanan\/e2e-layanan$/)
    await expect(page.getByRole('heading', { level: 1, name: 'E2E Layanan' })).toBeVisible()
  })

  test('portofolio terbit tampil dengan tautan proyek yang aman', async ({ page }) => {
    await page.goto('/portofolio')
    await page.getByRole('link', { name: 'E2E Proyek' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'E2E Proyek' })).toBeVisible()
    const tautan = page.getByRole('link', { name: /Kunjungi proyek/ })
    await expect(tautan).toHaveAttribute('href', 'https://example.com/proyek')
    await expect(tautan).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('Tentang terbit tampil di menu; legal belum terbit 404 dan tidak di footer', async ({
    page,
  }) => {
    expect((await page.goto('/tentang'))?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'Tentang E2E' })).toBeVisible()
    await expect(page.locator('a[href="/tentang"]').first()).toBeAttached()
    await expect(page.locator('footer a[href="/kebijakan-privasi"]')).toHaveCount(0)
    expect((await page.goto('/kebijakan-privasi'))?.status()).toBe(404)
  })
})
