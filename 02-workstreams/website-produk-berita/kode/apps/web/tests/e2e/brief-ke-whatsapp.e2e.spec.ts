import { expect, test } from '@playwright/test'
import { getTestPayload } from '../helpers/payload'

test('jasa web -> brief -> whatsapp', async ({ page }) => {
  await page.route('https://wa.me/**', (r) => r.fulfill({ status: 200, body: 'ok' }))

  await page.goto('/jasa-web')
  await expect(page.getByText('Mulai dari Rp1.500.000')).toBeVisible()
  await page.getByRole('link', { name: 'Pilih paket' }).first().click()

  await expect(page).toHaveURL(/\/jasa-web\/brief\?paket=\d+/)
  await expect(page.getByLabel('Paket').locator('option:checked')).toHaveText('Paket Mulai')

  await page.getByLabel('Nama', { exact: true }).fill('Budi Santoso')
  await page.getByLabel('Nomor WhatsApp').fill('081234567890')
  await page.getByLabel('Nama usaha').fill('Toko Maju')
  await page.getByLabel('Jenis website').selectOption('toko-online')
  await page.getByLabel('Anggaran').selectOption('2-5jt')
  await page.getByLabel('Keinginan desain').fill('Warna biru & hijau')
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', {
    timeout: 30000,
  })
  await page.getByRole('button', { name: 'Kirim brief' }).click()

  await page.waitForURL(/^https:\/\/wa\.me\//)
  expect(page.url()).toContain('No.%20brief')

  const payload = await getTestPayload()
  const { docs } = await payload.find({ collection: 'brief', overrideAccess: true })
  expect(docs).toHaveLength(1)
  expect(docs[0].status).toBe('baru')
  expect(docs[0].nama).toBe('Budi Santoso')
  expect(page.url()).toContain(encodeURIComponent(`#${docs[0].id}`))
})

test('kegagalan validasi menampilkan pesan dan mempertahankan isian', async ({ page }) => {
  await page.goto('/jasa-web/brief')
  await page.getByLabel('Nama', { exact: true }).fill('   ')
  await page.getByLabel('Nomor WhatsApp').fill('081234567890')
  await page.getByLabel('Nama usaha').fill('Toko Maju')
  await page.getByLabel('Jenis website').selectOption('landing-page')
  await page.getByLabel('Keinginan desain').fill('Warna biru')
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', {
    timeout: 30000,
  })
  await page.getByRole('button', { name: 'Kirim brief' }).click()

  await expect(page.locator('p[role="alert"]')).toHaveText('Nama wajib diisi.')
  await expect(page.getByLabel('Nomor WhatsApp')).toHaveValue('081234567890')
  await expect(page.getByLabel('Nama usaha')).toHaveValue('Toko Maju')
  await expect(page.getByLabel('Jenis website')).toHaveValue('landing-page')
  await expect(page.getByLabel('Keinginan desain')).toHaveValue('Warna biru')
})
