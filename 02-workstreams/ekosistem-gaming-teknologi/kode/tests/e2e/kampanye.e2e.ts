import { expect, test } from '@playwright/test'

import { masuk, siapkanData } from './data'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

const SETELAH_RELOAD = { timeout: 15_000 }
const JAM = 60 * 60 * 1000

// ADS-01/02: kampanye dibuat di admin, status hanya berubah lewat panel transisi.
test('panel kampanye: ajukan sampai jadwalkan dengan override pembayaran', async ({
  page,
  request,
}, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  test.setTimeout(120_000)
  const headers = { Authorization: `JWT ${token}` }
  const slot = (await (await request.get('/api/ad-slots?limit=1', { headers })).json()).docs[0]
  const pengiklan = await request.post('/api/advertisers', {
    headers,
    data: {
      companyName: `PT E2E ${info.project.name}`,
      contactName: 'Kontak',
      email: 'e2e-iklan@biinzzhot.test',
    },
  })
  expect(pengiklan.ok()).toBe(true)
  const buat = await request.post('/api/campaigns', {
    headers,
    data: {
      advertiser: (await pengiklan.json()).doc.id,
      name: `Kampanye E2E ${info.project.name} ${Date.now()}`,
      startAt: new Date(Date.now() + JAM).toISOString(),
      endAt: new Date(Date.now() + 72 * JAM).toISOString(),
      agreedPrice: 2_000_000,
      slots: [slot.id],
      // Status di body diabaikan server: kampanye baru selalu draf.
      status: 'active',
    },
  })
  expect(buat.ok()).toBe(true)
  const kampanye = (await buat.json()).doc
  expect(kampanye.status).toBe('draft')

  // Endpoint transisi menolak tanpa sesi dan tanpa body yang sah.
  expect(
    (
      await request.post(`/api/campaigns/${kampanye.id}/transition`, { data: { to: 'submitted' } })
    ).status(),
  ).toBe(401)
  expect(
    (
      await request.post(`/api/campaigns/${kampanye.id}/transition`, {
        headers,
        data: { to: 'bukan-status' },
      })
    ).status(),
  ).toBe(400)

  await page.request.post('/api/users/login', {
    data: {
      email: 'e2e@biinzzhot.test',
      password: process.env.E2E_PASSWORD ?? 'sandi-e2e-db-sekali-pakai',
    },
  })
  await page.goto(`/admin/collections/campaigns/${kampanye.id}`)
  const panel = page.locator('.panel-transisi')
  await expect(panel.getByRole('heading', { name: 'Status: Draf' })).toBeVisible(SETELAH_RELOAD)

  for (const [tombol, status] of [
    ['Ajukan', 'Diajukan'],
    ['Mulai tinjau', 'Sedang ditinjau'],
    ['Setujui, tunggu pembayaran', 'Menunggu pembayaran'],
  ] as const) {
    await panel.getByRole('button', { name: tombol }).click()
    await expect(panel.getByRole('heading', { name: `Status: ${status}` })).toBeVisible(
      SETELAH_RELOAD,
    )
  }

  // Belum ada pembayaran lunas: panel meminta alasan override.
  await panel.getByRole('button', { name: 'Jadwalkan' }).click()
  await expect(panel.getByText('Pembayaran lunas Rp0 dari Rp2.000.000')).toBeVisible()
  await panel.getByRole('group').getByRole('button', { name: 'Jadwalkan' }).click()
  await expect(panel.getByRole('alert')).toContainText('belum mencapai harga')
  await panel.getByLabel('Alasan override (wajib)').fill('Klien kontrak tahunan, bayar termin.')
  await panel.getByRole('group').getByRole('button', { name: 'Jadwalkan' }).click()
  await expect(panel.getByRole('heading', { name: 'Status: Terjadwal' })).toBeVisible(
    SETELAH_RELOAD,
  )
  await expect(page.getByLabel('Alasan status')).toHaveValue(
    'Override pembayaran: Klien kontrak tahunan, bayar termin.',
  )
})
