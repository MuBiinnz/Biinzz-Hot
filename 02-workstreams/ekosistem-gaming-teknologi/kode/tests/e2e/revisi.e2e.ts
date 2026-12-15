import { expect, test } from '@playwright/test'

import { SLUG, masuk, siapkanData } from './data'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

// EDT-08: riwayat revisi untuk editor, tanpa bocor ke contributor lain.
test('editor melihat daftar versi dan membandingkan isi', async ({ page, request }, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  test.setTimeout(90_000)
  const headers = { Authorization: `JWT ${token}` }
  const unik = `${info.project.name}-${Date.now()}`
  const buat = await request.post('/api/articles', {
    headers,
    data: { title: `Revisi pertama ${unik}` },
  })
  const id = (await buat.json()).doc.id
  await request.patch(`/api/articles/${id}`, {
    headers,
    data: { title: `Revisi kedua ${unik}` },
  })

  // Contributor lain tidak bisa membaca versi draf ini lewat API.
  const email = `pembaca-versi-${unik}@biinzzhot.test`
  const sandi = `sandi-${unik}`
  await request.post('/api/users', {
    headers,
    data: { name: 'Pembaca Versi', email, password: sandi, role: 'contributor' },
  })
  const tk = (
    await (await request.post('/api/users/login', { data: { email, password: sandi } })).json()
  ).token
  const versiOrangLain = await request.get(`/api/articles/versions?where[parent][equals]=${id}`, {
    headers: { Authorization: `JWT ${tk}` },
  })
  expect(versiOrangLain.ok()).toBe(true)
  expect((await versiOrangLain.json()).docs).toHaveLength(0)

  await page.request.post('/api/users/login', {
    data: {
      email: 'e2e@biinzzhot.test',
      password: process.env.E2E_PASSWORD ?? 'sandi-e2e-db-sekali-pakai',
    },
  })
  await page.goto(`/admin/collections/articles/${id}/versions`)
  await page.waitForLoadState('networkidle')
  const baris = page.locator('table tbody tr')
  await expect(baris).toHaveCount(2)

  await baris.first().locator('a').first().click()
  await page.waitForLoadState('networkidle')
  await expect(page).toHaveURL(new RegExp(`/admin/collections/articles/${id}/versions/`))
  await expect(page.getByText(`Revisi kedua ${unik}`).first()).toBeVisible()
  await expect(page.getByText(`Revisi pertama ${unik}`).first()).toBeVisible()
})

test('panel status menampilkan riwayat dan catatan editor', async ({ page, request }) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  const headers = { Authorization: `JWT ${token}` }
  const terbit = await request.get(`/api/articles?where[slug][equals]=${SLUG.terbit}&depth=0`, {
    headers,
  })
  const id = (await terbit.json()).docs[0].id
  await page.request.post('/api/users/login', {
    data: {
      email: 'e2e@biinzzhot.test',
      password: process.env.E2E_PASSWORD ?? 'sandi-e2e-db-sekali-pakai',
    },
  })
  await page.goto(`/admin/collections/articles/${id}`)
  const riwayat = page.locator('.panel-transisi__riwayat')
  await expect(riwayat.getByRole('heading', { name: 'Riwayat status' })).toBeVisible()
  await expect(riwayat.getByText('Disetujui → Terbit')).toBeVisible()
})
