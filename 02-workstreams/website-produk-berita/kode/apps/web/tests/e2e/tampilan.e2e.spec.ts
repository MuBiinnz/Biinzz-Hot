import { expect, test } from '@playwright/test'

const TAUTAN = ['Produk', 'Berita', 'Jasa Web', 'Tentang', 'Kontak']

test.describe('ponsel 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('menu navigasi bisa dibuka dan menutup setelah pindah halaman', async ({ page }) => {
    await page.goto('/')
    const header = page.locator('header')
    const tautanMenu = (nama: string) => header.getByRole('link', { name: nama, exact: true }).locator('visible=true')
    for (const nama of TAUTAN) await expect(tautanMenu(nama)).toHaveCount(0)
    await header.getByText('Menu', { exact: true }).click()
    for (const nama of TAUTAN) await expect(tautanMenu(nama)).toBeVisible()
    await tautanMenu('Berita').click()
    await expect(page).toHaveURL(/\/berita$/, { timeout: 30000 })
    for (const nama of TAUTAN) await expect(tautanMenu(nama)).toHaveCount(0)
  })

  test('mengetuk tautan ke halaman yang sedang dibuka menutup menu', async ({ page }) => {
    await page.goto('/berita')
    const header = page.locator('header')
    const tautanMenu = (nama: string) => header.getByRole('link', { name: nama, exact: true }).locator('visible=true')
    await header.getByText('Menu', { exact: true }).click()
    await expect(tautanMenu('Berita')).toBeVisible()
    await tautanMenu('Berita').click()
    for (const nama of TAUTAN) await expect(tautanMenu(nama)).toHaveCount(0)
  })

  test('target sentuh di katalog dan berita minimal 44 px', async ({ page }) => {
    await page.goto('/produk')
    const pil = page.getByRole('navigation', { name: 'Filter jenis' }).getByRole('link')
    expect(await pil.count()).toBeGreaterThan(0)
    for (let i = 0; i < (await pil.count()); i++) {
      expect((await pil.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    await page.goto('/berita')
    const cari = page.getByRole('button', { name: /cari/i })
    expect((await cari.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  })
})

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('tautan navigasi langsung terlihat', async ({ page }) => {
    await page.goto('/')
    for (const nama of TAUTAN) {
      await expect(page.locator('header').getByRole('link', { name: nama, exact: true }).locator('visible=true')).toBeVisible()
    }
  })

  test('beranda punya h1 Biinzz dan #hero terlihat', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Biinzz')
    await expect(page.locator('#hero')).toBeVisible()
  })

  test('semua tautan header bertinggi minimal 44 px', async ({ page }) => {
    await page.goto('/')
    const tautan = page.locator('header a:visible')
    const n = await tautan.count()
    expect(n).toBeGreaterThanOrEqual(6)
    for (let i = 0; i < n; i++) {
      const kotak = await tautan.nth(i).boundingBox()
      expect(kotak!.height).toBeGreaterThanOrEqual(44)
    }
  })
})
