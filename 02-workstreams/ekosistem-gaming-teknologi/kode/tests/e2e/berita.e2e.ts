import { expect, test } from '@playwright/test'

test.describe('daftar berita', () => {
  test('/berita tampil dengan judul halaman dan tanpa overflow di mobile', async ({ page }) => {
    const res = await page.goto('/berita')
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: 'Berita' })).toBeVisible()
    await expect(page).toHaveTitle(/^Berita \| /)
    const meluap = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(meluap).toBe(false)
  })

  test('nomor halaman tidak valid tidak membuat error', async ({ page }) => {
    const res = await page.goto('/berita?halaman=abc')
    expect(res?.status()).toBe(200)
  })

  test('halaman di luar rentang menghasilkan 404', async ({ page }) => {
    const res = await page.goto('/berita?halaman=999')
    expect(res?.status()).toBe(404)
  })

  test('kategori dan tag yang tidak ada menghasilkan 404', async ({ page }) => {
    expect((await page.goto('/kategori/tidak-ada-sama-sekali'))?.status()).toBe(404)
    expect((await page.goto('/tag/tidak-ada-sama-sekali'))?.status()).toBe(404)
  })
})
