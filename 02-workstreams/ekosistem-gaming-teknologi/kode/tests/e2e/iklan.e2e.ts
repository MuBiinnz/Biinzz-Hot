import { expect, test, type APIRequestContext } from '@playwright/test'

import { masuk, pastikanGambar, siapkanData } from './data'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

const JAM = 60 * 60 * 1000

/** Kampanye tayang di `beranda-atas` lewat alur transisi resmi. Mengembalikan id kampanye. */
async function kampanyeTayang(api: APIRequestContext, nama: string): Promise<number> {
  const headers = { Authorization: `JWT ${token}` }
  const slot = (
    await (await api.get('/api/ad-slots?where[key][equals]=beranda-atas', { headers })).json()
  ).docs[0]
  const pengiklan = (
    await (
      await api.post('/api/advertisers', {
        headers,
        data: { companyName: `PT ${nama}`, contactName: 'K', email: 'tayang@biinzzhot.test' },
      })
    ).json()
  ).doc
  const harga = 1_500_000
  const k = (
    await (
      await api.post('/api/campaigns', {
        headers,
        data: {
          advertiser: pengiklan.id,
          name: nama,
          startAt: new Date(Date.now() - JAM).toISOString(),
          endAt: new Date(Date.now() + 24 * JAM).toISOString(),
          agreedPrice: harga,
          slots: [slot.id],
          payments: [
            {
              amount: harga,
              paidAt: new Date().toISOString(),
              method: 'transfer',
              status: 'lunas',
            },
          ],
        },
      })
    ).json()
  ).doc
  const c = await api.post('/api/ad-creatives', {
    headers,
    data: {
      campaign: k.id,
      name: `Creative ${nama}`,
      format: 'banner',
      media: await pastikanGambar(api, token!),
      destinationUrl: 'https://pengiklan.example/promo',
      altText: `Promo ${nama}`,
      approvalStatus: 'disetujui',
    },
  })
  expect(c.ok()).toBe(true)
  for (const to of ['submitted', 'under_review', 'awaiting_payment', 'scheduled']) {
    const r = await api.post(`/api/campaigns/${k.id}/transition`, { headers, data: { to } })
    expect(r.ok(), `${to}: ${await r.text()}`).toBe(true)
  }
  return k.id
}

/** Kampanye uji selalu dibatalkan agar tidak ikut tayang di test lain (pemilihan acak berbobot). */
const batalkan = (api: APIRequestContext, id: number) =>
  api.post(`/api/campaigns/${id}/transition`, {
    headers: { Authorization: `JWT ${token}` },
    data: { to: 'cancelled', reason: 'Selesai uji E2E' },
  })

const setelIklan = (api: APIRequestContext, adsEnabled: boolean) =>
  api.post('/api/globals/site-settings', {
    headers: { Authorization: `JWT ${token}` },
    data: { adsEnabled },
  })

// ADS-03: iklan tayang hanya bila semua syarat eligibilitas terpenuhi.
test('iklan tayang di beranda dengan label, lalu hilang saat kampanye dijeda', async ({
  page,
  request,
}, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  test.setTimeout(90_000)
  const nama = `Tayang E2E ${info.project.name} ${Date.now()}`
  const id = await kampanyeTayang(request, nama)
  expect((await setelIklan(request, true)).ok()).toBe(true)
  try {
    await page.goto('/')
    const slot = page.locator('aside[data-slot-iklan="beranda-atas"]')
    await expect(slot).toBeVisible()
    await expect(slot.getByText('Iklan', { exact: true })).toBeVisible()
    const tautan = slot.getByRole('link', { name: `Promo ${nama}` })
    await expect(tautan).toHaveAttribute('rel', /sponsored/)
    // Rasio slot tetap 970:250, jadi gambar yang dimuat tidak menggeser tata letak.
    const kotak = await tautan.boundingBox()
    expect(kotak).not.toBeNull()
    expect(Math.abs(kotak!.width / kotak!.height - 970 / 250)).toBeLessThan(0.05)

    const tayang = await request.post(`/api/campaigns/${id}/transition`, {
      headers: { Authorization: `JWT ${token}` },
      data: { to: 'active' },
    })
    // Kampanye terjadwal yang periodenya berjalan bisa ditayangkan, lalu dijeda.
    expect(tayang.ok(), await tayang.text()).toBe(true)
    const r = await request.post(`/api/campaigns/${id}/transition`, {
      headers: { Authorization: `JWT ${token}` },
      data: { to: 'paused', reason: 'Uji E2E' },
    })
    expect(r.ok(), await r.text()).toBe(true)
    await page.goto('/')
    await expect(page.locator('aside[data-slot-iklan]')).toHaveCount(0)
  } finally {
    await setelIklan(request, false)
    await batalkan(request, id)
  }
})

// ADS-04: impresi saat terlihat ≥1 detik, klik lewat token, dedupe, dan penolakan diam.
test.describe('pencatatan impresi & klik', () => {
  // UA browser biasa: UA bawaan Playwright (HeadlessChrome) sengaja ditolak filter bot.
  test.use({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  })

  test('impresi dan klik tercatat sekali; token palsu ke beranda', async ({
    page,
    request,
  }, info) => {
    test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
    test.setTimeout(120_000)
    const headers = { Authorization: `JWT ${token}` }
    const nama = `Event E2E ${info.project.name} ${Date.now()}`
    const id = await kampanyeTayang(request, nama)
    const jumlah = async (type: string) =>
      (
        await (
          await request.get(
            `/api/ad-events?where[campaign][equals]=${id}&where[type][equals]=${type}&limit=0`,
            { headers },
          )
        ).json()
      ).totalDocs as number
    expect((await setelIklan(request, true)).ok()).toBe(true)
    try {
      await page.goto('/')
      const slot = page.locator('aside[data-slot-iklan="beranda-atas"]')
      await slot.scrollIntoViewIfNeeded()
      await expect.poll(() => jumlah('impression'), { timeout: 10_000 }).toBe(1)

      // Muat ulang: pengunjung & jendela 30 menit sama → tidak dihitung lagi.
      await page.reload()
      await page.locator('aside[data-slot-iklan="beranda-atas"]').scrollIntoViewIfNeeded()
      await page.waitForTimeout(2000)
      expect(await jumlah('impression')).toBe(1)

      // Klik: server mencatat lalu 302 ke URL tujuan dari DB. Diuji lewat HTTP karena Playwright
      // tidak mencegat navigasi lanjutan setelah redirect ke domain luar.
      const href = await slot.getByRole('link', { name: `Promo ${nama}` }).getAttribute('href')
      expect(href).toMatch(/^\/api\/iklan\/klik\//)
      const klik = await request.get(href!, {
        maxRedirects: 0,
        headers: { 'user-agent': await page.evaluate(() => navigator.userAgent) },
      })
      expect(klik.status()).toBe(302)
      expect(klik.headers().location).toBe('https://pengiklan.example/promo')
      await expect.poll(() => jumlah('click')).toBe(1)

      // Bot: diam-diam 204, tidak dihitung.
      const tokenIklan = (
        await (await request.get('/', { headers: { 'user-agent': 'x' } })).text()
      ).match(/\/api\/iklan\/klik\/([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)/)?.[1]
      expect(tokenIklan).toBeTruthy()
      const bot = await request.post('/api/iklan/event', {
        headers: { 'user-agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' },
        data: JSON.stringify({ token: tokenIklan }),
      })
      expect(bot.status()).toBe(204)
      expect(await jumlah('impression')).toBe(1)

      // Token palsu atau body rusak: klik ke beranda, event 204.
      const palsu = await request.get('/api/iklan/klik/palsu.token', { maxRedirects: 0 })
      expect(palsu.status()).toBe(302)
      expect(new URL(palsu.headers().location).pathname).toBe('/')
      expect((await request.post('/api/iklan/event', { data: 'bukan json' })).status()).toBe(204)

      // ADS-05: laporan kampanye memuat angka yang sama, lewat API dan di halaman admin.
      const laporan = await request.get(`/api/campaigns/${id}/report`, { headers })
      expect(laporan.ok()).toBe(true)
      expect((await laporan.json()).laporan.total).toEqual({ impresi: 1, klik: 1, ctr: 1 })
      await page.request.post('/api/users/login', {
        data: {
          email: 'e2e@biinzzhot.test',
          password: process.env.E2E_PASSWORD ?? 'sandi-e2e-db-sekali-pakai',
        },
      })
      await page.goto(`/admin/collections/campaigns/${id}`)
      const panel = page.locator('.laporan-kampanye')
      await expect(panel.getByRole('heading', { name: 'Laporan kampanye' })).toBeVisible({
        timeout: 15_000,
      })
      await expect(panel.locator('dl')).toContainText('100,00%')
      await expect(panel.getByRole('table', { name: 'Per creative' })).toContainText(
        `Creative ${nama}`,
      )
    } finally {
      await setelIklan(request, false)
      await batalkan(request, id)
    }
  })
})
