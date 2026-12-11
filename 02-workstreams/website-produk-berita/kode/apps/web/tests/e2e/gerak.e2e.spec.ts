import { expect, test } from '@playwright/test'
import { pantauSkrip } from './helpers/skrip'

const judulBagian = ['Untuk Gamer', 'Untuk Bisnis', 'Berita terbaru']

test('beranda -> html mendapat kelas lenis', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/lenis/, { timeout: 10000 })
})

test('beranda dengan reduced-motion -> tanpa lenis, semua bagian terlihat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.waitForTimeout(2500)
  await expect(page.locator('html')).not.toHaveClass(/lenis/)
  for (const j of judulBagian) await expect(page.getByRole('heading', { level: 2, name: j })).toBeVisible()
})

test('reduced-motion dinyalakan di tengah sesi -> lenis dilepas', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/lenis/, { timeout: 10000 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('html')).not.toHaveClass(/lenis/)
})

test('pindah ke /berita -> lenis hilang, tanpa kode ScrollTrigger', async ({ page }) => {
  test.setTimeout(90000)
  const hitung = pantauSkrip(page, 'ScrollTrigger')
  // Muat langsung /berita dahulu: skrip beranda tidak boleh ikut. Lalu uji pindah klien dari beranda.
  await page.goto('/berita')
  await expect(page.getByText('Berita Satu')).toBeVisible()
  await page.waitForTimeout(2500)
  expect(await hitung()).toBe(0)
  await page.goto('/berita/berita-satu')
  await expect(page.getByRole('heading', { name: 'Berita Satu' })).toBeVisible()
  await page.waitForTimeout(2500)
  expect(await hitung()).toBe(0)

  // Kontrol positif: pemeriksaan yang sama memang menangkap penanda di beranda.
  const hitungBeranda = pantauSkrip(page, 'ScrollTrigger')
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/lenis/, { timeout: 10000 })
  expect(await hitungBeranda()).toBeGreaterThan(0)
  await expect(page.locator('html')).toHaveClass(/lenis/, { timeout: 10000 })
  await page.getByRole('link', { name: 'Berita', exact: true }).first().click()
  await expect(page).toHaveURL(/\/berita$/)
  await expect(page.locator('html')).not.toHaveClass(/lenis/)
})

test.describe('tanpa JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('semua heading bagian beranda terlihat', async ({ page }) => {
    await page.goto('/')
    for (const j of judulBagian) await expect(page.getByRole('heading', { name: j })).toBeVisible()
  })
})
