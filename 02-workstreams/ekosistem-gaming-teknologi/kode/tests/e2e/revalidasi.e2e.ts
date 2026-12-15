import { expect, test } from '@playwright/test'

import { masuk, siapkanData } from './data'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

// Data cache dipakai halaman publik; perubahan dari CMS harus tetap tampil dalam hitungan detik.
test('perubahan layanan di CMS langsung tampil walau halaman sudah ter-cache', async ({
  page,
  request,
}, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  const headers = { Authorization: `JWT ${token}` }
  const slug = `e2e-revalidasi-${info.project.name}`
  const cari = await request.get(`/api/services?where[slug][equals]=${slug}&depth=0`, { headers })
  let id: number | undefined = (await cari.json()).docs?.[0]?.id
  if (!id) {
    const buat = await request.post('/api/services', {
      headers,
      data: { slug, title: 'Revalidasi Awal', summary: 'Ringkasan awal.', published: true },
    })
    expect(buat.ok()).toBe(true)
    id = (await buat.json()).doc.id
  }

  // Muat dua kali agar data cache pasti terisi.
  await page.goto(`/layanan/${slug}`)
  await page.reload()

  const judulBaru = `Revalidasi ${Date.now()}`
  const ubah = await request.patch(`/api/services/${id}`, { headers, data: { title: judulBaru } })
  expect(ubah.ok()).toBe(true)

  await expect
    .poll(
      async () => {
        await page.goto(`/layanan/${slug}`)
        return page.getByRole('heading', { level: 1 }).textContent()
      },
      { timeout: 10_000 },
    )
    .toBe(judulBaru)
})
