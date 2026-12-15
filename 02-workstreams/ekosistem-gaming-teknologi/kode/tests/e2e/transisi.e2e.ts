import { expect, test } from '@playwright/test'

import { SLUG, masuk, siapkanData, transisi } from './data'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

// Endpoint transisi adalah satu-satunya jalur untuk mengubah status artikel (TDD §5.3, §6.1).
test.describe('POST /api/articles/:id/transition', () => {
  test('tanpa sesi = 401, body rusak = 400, transisi tidak sah = 409', async ({ request }) => {
    test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
    const headers = { Authorization: `JWT ${token}` }
    const cari = await request.get(`/api/articles?where[slug][equals]=${SLUG.draft}&depth=0`, {
      headers,
    })
    const id: number = (await cari.json()).docs[0].id

    const tanpaSesi = await request.post(`/api/articles/${id}/transition`, {
      data: { to: 'submitted' },
    })
    expect(tanpaSesi.status()).toBe(401)

    const rusak = await request.post(`/api/articles/${id}/transition`, {
      headers,
      data: { to: 'terbit-sekarang' },
    })
    expect(rusak.status()).toBe(400)

    const lompat = await transisi(request, token!, id, 'published')
    expect(lompat.status()).toBe(409)
    expect((await lompat.json()).error).toMatch(/tidak bisa berpindah/)

    const belumLengkap = await transisi(request, token!, id, 'submitted')
    expect(belumLengkap.status()).toBe(422)
    expect((await belumLengkap.json()).error).toMatch(/Lengkapi/)

    const tidakAda = await transisi(request, token!, 99_999_999, 'submitted')
    expect(tidakAda.status()).toBe(404)
  })

  test('status tidak bisa diubah lewat REST biasa', async ({ request }) => {
    test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
    const headers = { Authorization: `JWT ${token}` }
    const cari = await request.get(`/api/articles?where[slug][equals]=${SLUG.draft}&depth=0`, {
      headers,
    })
    const id: number = (await cari.json()).docs[0].id
    const patch = await request.patch(`/api/articles/${id}`, {
      headers,
      data: { status: 'published' },
    })
    expect(patch.ok()).toBe(true)
    expect((await patch.json()).doc.status).toBe('draft')
    expect((await request.get(`/berita/${SLUG.draft}`)).status()).toBe(404)
  })
})
