import { expect, test } from '@playwright/test'

import { siapkanData } from './data'

let siap = false

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  siap = await siapkanData(api)
  await api.dispose()
})

test('tombol cari di header membuka /cari; kueri kosong aman dan tidak diindeks', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Cari berita' }).click()
  await expect(page).toHaveURL(/\/cari$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Cari berita' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

  await page.goto('/cari?q=%20a%20')
  await expect(page.getByRole('status')).toContainText('minimal 2 huruf')
})

test('kata kunci tanpa hasil menampilkan state kosong', async ({ page }) => {
  await page.goto('/cari?q=tidak-ada-yang-cocok-xyz')
  await expect(page.getByText('Tidak ada artikel yang cocok')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Lihat semua berita' })).toBeVisible()
})

test('mencari lewat form menampilkan artikel terbit, bukan draft', async ({ page }) => {
  test.skip(!siap, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  await page.goto('/cari')
  await page.getByRole('searchbox', { name: 'Kata kunci' }).fill('e2e artikel')
  await page.getByRole('button', { name: 'Cari', exact: true }).click()
  await expect(page).toHaveURL(/\/cari\?q=e2e\+artikel$/)
  await expect(page.getByRole('link', { name: 'E2E artikel terbit' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'E2E artikel draft' })).toHaveCount(0)
})
