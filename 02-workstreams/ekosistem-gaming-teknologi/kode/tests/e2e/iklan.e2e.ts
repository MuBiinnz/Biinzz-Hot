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
  }
})
