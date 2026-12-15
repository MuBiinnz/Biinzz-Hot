import { expect, test } from '@playwright/test'

import { siapkanData } from './data'

// Batas 5 kiriman/jam per IP: file ini hanya mengirim 1 form valid per proyek (desktop + mobile).
let siap = false

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  siap = await siapkanData(api)
  await api.dispose()
})

test('form kontak: kiriman kosong menampilkan galat per bidang, isian valid berhasil', async ({
  page,
}) => {
  await page.goto('/kontak')
  await expect(page.getByRole('heading', { level: 1, name: 'Kontak' })).toBeVisible()
  // Honeypot tidak terlihat dan tidak bisa dicapai Tab.
  await expect(page.locator('input[name="situs_web"]')).not.toBeInViewport()

  await page.getByRole('button', { name: 'Kirim pesan' }).click()
  await expect(page.locator('form [role="alert"]')).toBeVisible()
  const nama = page.getByLabel('Nama')
  await expect(nama).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true')

  await nama.fill('Pengunjung E2E')
  await page.getByLabel('Email').fill('pengunjung@contoh.test')
  // Nilai yang sudah diisi tetap ada setelah galat; pesan masih kosong.
  await page.getByLabel('Ceritakan kebutuhanmu').fill('Butuh website company profile dengan blog.')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Kirim pesan' }).click()

  const status = page.getByRole('status').filter({ hasText: 'Terima kasih' })
  await expect(status).toBeVisible()
  await expect(status).toBeFocused()
})

test('CTA layanan membuka form kontak dengan layanan terpilih', async ({ page }) => {
  test.skip(!siap, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  await page.goto('/layanan/e2e-layanan')
  await page.getByRole('link', { name: /Diskusikan proyek/ }).click()
  await expect(page).toHaveURL(/\/kontak\?layanan=e2e-layanan$/)
  const pilihan = page.getByLabel('Layanan yang diminati')
  await expect(pilihan.locator('option:checked')).toHaveText('E2E Layanan')
})

test('/pasang-iklan menampilkan format iklan dan form permintaan', async ({ page }) => {
  await page.goto('/pasang-iklan')
  await expect(page.getByRole('heading', { level: 1, name: 'Pasang Iklan' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Konten bersponsor' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kirim permintaan' })).toBeVisible()
  // Tanpa pilihan layanan di form iklan.
  await expect(page.getByLabel('Layanan yang diminati')).toHaveCount(0)
})
