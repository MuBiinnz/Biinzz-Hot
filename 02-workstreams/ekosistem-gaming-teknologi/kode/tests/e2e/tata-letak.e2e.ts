import { expect, test } from '@playwright/test'

test.describe('tata letak situs', () => {
  test('skip link muncul saat Tab pertama dan memindahkan fokus ke konten', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Langsung ke konten' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page.locator('main#konten')).toBeFocused()
  })

  test('toggle tema mengganti mode dan pilihan tersimpan setelah muat ulang', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-theme', 'light')

    await page.getByRole('button', { name: 'Aktifkan mode gelap' }).click()
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByRole('button', { name: 'Aktifkan mode terang' })).toBeVisible()

    await page.reload()
    await expect(html).toHaveAttribute('data-theme', 'dark')
  })

  test('tema awal mengikuti preferensi sistem', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })

  test('tidak ada overflow horizontal di 360px dan footer tampil', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/')
    const meluap = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(meluap).toBe(false)
    await expect(page.getByRole('contentinfo')).toBeVisible()
  })
})

test.describe('menu mobile', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('buka, Escape menutup, fokus kembali ke tombol', async ({ page }) => {
    await page.goto('/')
    const tombol = page.getByRole('button', { name: 'Menu' })
    await expect(tombol).toHaveAttribute('aria-expanded', 'false')

    await tombol.click()
    await expect(tombol).toHaveAttribute('aria-expanded', 'true')
    const panel = page.locator(`#${await tombol.getAttribute('aria-controls')}`)
    await expect(panel.getByRole('link', { name: 'Beranda' })).toBeVisible()
    await expect(panel.getByRole('link', { name: 'Beranda' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await page.keyboard.press('Escape')
    await expect(tombol).toHaveAttribute('aria-expanded', 'false')
    await expect(panel).toBeHidden()
    await expect(tombol).toBeFocused()
  })

  test('target sentuh kontrol header minimal 44px', async ({ page }) => {
    await page.goto('/')
    for (const nama of ['Menu', /Aktifkan mode|Ganti tema/]) {
      const kotak = await page.getByRole('button', { name: nama }).boundingBox()
      expect(kotak?.height).toBeGreaterThanOrEqual(44)
    }
  })
})
