import { expect, test } from '@playwright/test'
import sharp from 'sharp'

import { SLUG, masuk, siapkanData, transisi } from './data'
import { paragrafLexical } from '../../src/seed/lexical'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

// Acceptance EDT-07: contributor submit → editor approve → publik, dan dashboard kontributor.
test('kontributor menulis, editor menerbitkan, dashboard kontributor menampilkan hasilnya', async ({
  page,
  request,
}, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  test.setTimeout(120_000)
  const admin = { Authorization: `JWT ${token}` }
  const unik = `${info.project.name}-${Date.now()}`
  const email = `kontributor-${unik}@biinzzhot.test`
  const sandi = `sandi-kontributor-${unik}`

  const akun = await request.post('/api/users', {
    headers: admin,
    data: { name: `Kontributor ${unik}`, email, password: sandi, role: 'contributor' },
  })
  expect(akun.ok()).toBe(true)
  const login = await request.post('/api/users/login', { data: { email, password: sandi } })
  const k = { Authorization: `JWT ${(await login.json()).token}` }

  // Kontributor tidak bisa membuka draft milik orang lain.
  const draftLain = await request.get(`/api/articles?where[slug][equals]=${SLUG.draft}&depth=0`, {
    headers: admin,
  })
  const idDraftLain = (await draftLain.json()).docs[0].id
  expect((await request.get(`/api/articles/${idDraftLain}`, { headers: k })).status()).toBe(404)

  const buffer = await sharp({
    create: { width: 800, height: 450, channels: 3, background: '#335' },
  })
    .png()
    .toBuffer()
  const gambar = await request.post('/api/media', {
    headers: k,
    multipart: {
      file: { name: 'k.png', mimeType: 'image/png', buffer },
      _payload: JSON.stringify({ alt: 'Gambar kontributor' }),
    },
  })
  expect(gambar.ok()).toBe(true)
  const kategori = await request.get(`/api/categories?where[slug][equals]=${SLUG.kategori}`, {
    headers: k,
  })
  const judul = `Tulisan kontributor ${unik}`
  const buat = await request.post('/api/articles', {
    headers: k,
    data: {
      title: judul,
      excerpt: 'Ringkasan tulisan kontributor.',
      body: paragrafLexical('Isi tulisan kontributor.'),
      category: (await kategori.json()).docs[0].id,
      featuredImage: (await gambar.json()).doc.id,
    },
  })
  expect(buat.ok()).toBe(true)
  const { id, slug } = (await buat.json()).doc

  const tokenK = k.Authorization.replace('JWT ', '')
  expect((await transisi(request, tokenK, id, 'submitted')).status()).toBe(200)
  expect((await transisi(request, tokenK, id, 'in_review')).status()).toBe(403)
  for (const ke of ['in_review', 'approved', 'published']) {
    expect((await transisi(request, token!, id, ke)).status(), ke).toBe(200)
  }
  expect((await request.get(`/berita/${slug}`)).status()).toBe(200)

  // Dashboard kontributor.
  await page.request.post('/api/users/login', { data: { email, password: sandi } })
  await page.goto('/admin')
  await page.waitForLoadState('networkidle')
  const dasbor = page.locator('.dasbor-editorial')
  await expect(dasbor.getByRole('heading', { name: 'Artikel saya' })).toBeVisible()
  await expect(dasbor.getByRole('heading', { name: 'Antrean review' })).toHaveCount(0)
  await expect(dasbor.getByRole('link', { name: judul, exact: true })).toBeVisible()
  await expect(dasbor.getByText('1 Terbit', { exact: true })).toBeVisible()
  await expect(
    dasbor.getByRole('link', { name: `Artikel "${judul}" sudah terbit.`, exact: true }),
  ).toBeVisible()
  await expect(dasbor.getByText(/\d+ baru/)).toBeVisible()

  await dasbor.getByRole('button', { name: 'Tandai semua dibaca' }).click()
  await expect(dasbor.getByText(/\d+ baru/)).toHaveCount(0)
  await expect(dasbor.getByRole('button', { name: 'Tandai dibaca' })).toHaveCount(0)
})
