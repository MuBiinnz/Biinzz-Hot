import { expect, test } from '@playwright/test'

import { SLUG, masuk, pastikanGambar, siapkanData } from './data'
import { paragrafLexical } from '../../src/seed/lexical'

let token: string | null = null

test.beforeAll(async ({ playwright, baseURL }) => {
  const api = await playwright.request.newContext({ baseURL })
  if (await siapkanData(api)) token = await masuk(api)
  await api.dispose()
})

// EDT-04: tombol transisi kontekstual di panel admin; error server tampil jelas.
// Panel memuat ulang halaman admin setelah transisi; di profil mobile CI muatan ulang bisa > 5 detik.
const SETELAH_RELOAD = { timeout: 15_000 }

test('panel transisi di admin: kirim, review, minta revisi dengan catatan wajib', async ({
  page,
}, info) => {
  test.skip(!token, 'DB bukan DB uji kosong: data E2E tidak bisa disiapkan.')
  test.setTimeout(120_000)
  const headers = { Authorization: `JWT ${token}` }
  const kategori = await page.request.get(
    `/api/categories?where[slug][equals]=${SLUG.kategori}&depth=0`,
    { headers },
  )
  const buat = await page.request.post('/api/articles', {
    headers,
    data: {
      title: `E2E panel transisi ${info.project.name} ${Date.now()}`,
      excerpt: 'Ringkasan uji panel transisi.',
      body: paragrafLexical('Isi uji panel transisi.'),
      category: (await kategori.json()).docs[0].id,
      featuredImage: await pastikanGambar(page.request, token!),
    },
  })
  expect(buat.ok()).toBe(true)
  const id = (await buat.json()).doc.id

  // Login lewat API di konteks browser yang sama: cookie sesi ikut dipakai halaman admin.
  const login = await page.request.post('/api/users/login', {
    data: {
      email: 'e2e@biinzzhot.test',
      password: process.env.E2E_PASSWORD ?? 'sandi-e2e-db-sekali-pakai',
    },
  })
  expect(login.ok()).toBe(true)

  const panel = page.locator('.panel-transisi')
  await page.goto(`/admin/collections/articles/${id}`)
  await expect(panel.getByRole('heading', { name: 'Status: Draf' })).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Terbitkan sekarang' })).toHaveCount(0)

  await panel.getByRole('button', { name: 'Kirim ke editor' }).click()
  await expect(panel.getByRole('heading', { name: 'Status: Dikirim ke editor' })).toBeVisible(
    SETELAH_RELOAD,
  )

  await panel.getByRole('button', { name: 'Mulai review' }).click()
  await expect(panel.getByRole('heading', { name: 'Status: Sedang direview' })).toBeVisible(
    SETELAH_RELOAD,
  )
  await expect(panel.getByRole('button', { name: 'Setujui' })).toBeVisible()

  await panel.getByRole('button', { name: 'Minta revisi' }).click()
  await panel.getByRole('button', { name: 'Minta revisi' }).click()
  await expect(panel.getByRole('alert')).toHaveText('Catatan wajib diisi untuk transisi ini.')

  await panel.getByLabel('Catatan untuk penulis (wajib)').fill('Tambahkan sumber resmi.')
  await panel.getByRole('button', { name: 'Minta revisi' }).click()
  await expect(panel.getByRole('heading', { name: 'Status: Perlu revisi' })).toBeVisible(
    SETELAH_RELOAD,
  )
  await expect(panel.getByRole('button', { name: 'Kirim ulang ke editor' })).toBeVisible()
  // EDT-08: catatan editor tampil di riwayat status panel.
  await expect(panel.locator('.panel-transisi__riwayat blockquote').first()).toHaveText(
    'Tambahkan sumber resmi.',
  )
})
