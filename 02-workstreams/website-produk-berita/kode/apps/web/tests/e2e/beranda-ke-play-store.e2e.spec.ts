import { expect, test } from '@playwright/test'

const PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.contoh.game'

test('beranda -> kartu game -> tombol Play Store dalam 2 klik', async ({ page }) => {
  await page.goto('/')
  const gamer = page.locator('section', { has: page.getByRole('heading', { name: 'Untuk Gamer' }) })
  await expect(gamer.getByRole('link', { name: 'Game Unggulan' })).toBeVisible()
  await expect(gamer.getByRole('link', { name: 'Game Tanpa Demo' })).toHaveCount(0)

  await gamer.getByRole('link', { name: 'Game Unggulan' }).click()
  await expect(page).toHaveURL(/\/produk\/game-unggulan$/, { timeout: 30000 })
  const utama = page.getByRole('link', { name: 'Main / Download di Play Store' })
  await expect(utama).toHaveAttribute('href', PLAY_STORE)
  await expect(utama).toHaveAttribute('target', '_blank')
  await expect(utama).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(page.getByRole('link', { name: 'Lihat di itch.io' })).toHaveAttribute(
    'href',
    'https://contoh.itch.io/game',
  )
})

test('beranda: 3 berita terbaru di bagian sendiri, Lihat paket ke /jasa-web', async ({ page }) => {
  await page.goto('/')
  const bisnis = page.locator('section', { has: page.getByRole('heading', { name: 'Untuk Bisnis' }) })
  const berita = page.locator('section', { has: page.getByRole('heading', { name: 'Berita terbaru' }) })
  for (const judul of ['Berita Satu', 'Berita Dua', 'Berita Tiga']) {
    await expect(berita.getByText(judul)).toBeVisible()
    await expect(bisnis.getByText(judul)).toHaveCount(0)
  }
  await bisnis.getByRole('link', { name: 'Lihat paket' }).click()
  await expect(page).toHaveURL(/\/jasa-web$/, { timeout: 30000 })
})

test('detail produk: trailer, spesifikasi, developer, deskripsi', async ({ page }) => {
  await page.goto('/produk/game-unggulan')
  await expect(page.locator('iframe[src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"]')).toHaveAttribute(
    'loading',
    'lazy',
  )
  await expect(page.getByText('Petualangan seru di dunia kotak.')).toBeVisible()
  await expect(page.getByText('120 MB')).toBeVisible()
  await expect(page.getByText('8.0 ke atas')).toBeVisible()
  await page.getByRole('link', { name: 'Studio Contoh' }).click()
  await expect(page).toHaveURL(/\/developer\/dev-contoh$/, { timeout: 30000 })
  await expect(page.getByRole('heading', { name: 'Studio Contoh' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Game Unggulan' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Template Toko' })).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Game Diturunkan' })).toHaveCount(0)
  await expect(page.getByText('@contoh.test')).toHaveCount(0)
})

test('katalog: filter jenis dan jenis tak dikenal', async ({ page }) => {
  await page.goto('/produk')
  await expect(page.getByRole('link', { name: 'Template Toko' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Game Diturunkan' })).toHaveCount(0)

  await page.getByRole('link', { name: 'Template', exact: true }).click()
  await expect(page).toHaveURL(/\/produk\?jenis=template$/, { timeout: 30000 })
  await expect(page.getByRole('link', { name: 'Template Toko' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Game Unggulan' })).toHaveCount(0)

  await page.goto('/produk?jenis=tidak-ada')
  await expect(page.getByText('Belum ada produk.')).toBeVisible()
})

test('produk diturunkan dan slug tak dikenal -> 404', async ({ page }) => {
  expect((await page.goto('/produk/game-diturunkan'))?.status()).toBe(404)
  expect((await page.goto('/produk/tidak-ada'))?.status()).toBe(404)
  expect((await page.goto('/developer/tidak-ada'))?.status()).toBe(404)
})
