import { expect, test } from '@playwright/test'

import { SLUG, siapkanData } from './data'

let siap = false

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  siap = await siapkanData(api)
  await api.dispose()
})

test.describe('detail artikel & penulis', () => {
  test.beforeEach(() => {
    test.skip(!siap, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  })

  test('artikel terbit tampil lengkap dan aman', async ({ page }) => {
    const res = await page.goto(`/berita/${SLUG.terbit}`)
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'E2E artikel terbit' })).toBeVisible()
    await expect(page.getByText('Konten Bersponsor')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Sumber resmi uji' })).toHaveAttribute(
      'href',
      'https://example.com/sumber',
    )
    await expect(page.getByRole('link', { name: 'E2E Kategori' })).toBeVisible()
    await expect(page.getByRole('link', { name: '#e2e-tag' })).toBeVisible()
    // Tautan javascript: dari isi tidak pernah menjadi href.
    expect(await page.content()).not.toContain('javascript:alert')
    await expect(page.locator('h1')).toHaveCount(1)
  })

  test('draft menghasilkan 404', async ({ page }) => {
    expect((await page.goto(`/berita/${SLUG.draft}`))?.status()).toBe(404)
    expect((await page.goto('/berita/slug-yang-tidak-ada'))?.status()).toBe(404)
  })

  test('profil penulis menampilkan artikelnya; penulis tanpa artikel 404', async ({ page }) => {
    expect((await page.goto(`/penulis/${SLUG.penulis}`))?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'Penulis E2E' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'E2E artikel terbit' })).toBeVisible()
    expect((await page.goto('/penulis/tidak-ada'))?.status()).toBe(404)
  })

  test('dari daftar berita, kartu membuka detail; menu Berita tetap aktif', async ({ page }) => {
    await page.goto('/berita')
    await page.getByRole('link', { name: 'E2E artikel terbit' }).click()
    await expect(page).toHaveURL(new RegExp(`/berita/${SLUG.terbit}$`))
    // Desktop memakai tautan header; mobile memakai panel menu (tertutup, tetap ada di DOM).
    await expect(page.locator('a[href="/berita"][aria-current="true"]').first()).toBeAttached()
  })
})
