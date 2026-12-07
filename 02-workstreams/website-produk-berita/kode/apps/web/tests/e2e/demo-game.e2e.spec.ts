import { expect, test } from '@playwright/test'

test('iframe demo hanya muncul setelah klik Main demo', async ({ page }) => {
  await page.route('https://demo.example.test/**', (r) =>
    r.fulfill({ status: 200, contentType: 'text/html', body: '<p>demo</p>' }),
  )
  await page.goto('/produk/game-unggulan')
  await expect(page.locator('iframe[title*="demo" i]')).toHaveCount(0)

  await page.getByRole('button', { name: 'Main demo' }).click()
  const iframe = page.locator('iframe[title*="demo" i]')
  await expect(iframe).toHaveAttribute('src', 'https://demo.example.test/game/')
  await expect(iframe).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-pointer-lock')
  await expect(iframe).toHaveAttribute('allow', 'fullscreen')
})

test('produk tanpa demoUrl tidak menampilkan tombol demo', async ({ page }) => {
  await page.goto('/produk/game-tanpa-demo')
  await expect(page.getByRole('heading', { name: 'Game Tanpa Demo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Main demo' })).toHaveCount(0)
})
