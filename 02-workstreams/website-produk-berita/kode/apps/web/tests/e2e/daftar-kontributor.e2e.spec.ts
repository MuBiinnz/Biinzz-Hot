import { expect, test, type Page } from '@playwright/test'
import { getTestPayload } from '../helpers/payload'

const SANDI = 'sandi-aman-123'
const unik = Date.now().toString(36)

test.setTimeout(180000)

test.setTimeout(120_000)

async function isiDanKirim(page: Page, data: { nama: string; email: string; peran: 'penulis' | 'developer' }) {
  await page.goto('/daftar')
  await page.getByLabel('Nama', { exact: true }).fill(data.nama)
  await page.getByLabel('Email').fill(data.email)
  await page.getByLabel('Kata sandi').fill(SANDI)
  await page.getByLabel('Peran').selectOption(data.peran)
  await page.getByLabel('Alasan mendaftar').fill('Ingin berkontribusi.')
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 30000 })
  await page.getByRole('button', { name: 'Daftar' }).click()
}

async function masukAdmin(page: Page, email: string) {
  await page.context().clearCookies()
  await page.goto('/admin/login')
  await page.locator('input[name="email"]').fill(email)
  await page.locator('input[name="password"]').fill(SANDI)
  await page.getByRole('button', { name: 'Login' }).click()
}

async function setujui(email: string) {
  const payload = await getTestPayload()
  await payload.update({
    collection: 'users',
    where: { email: { equals: email } },
    data: { status: 'disetujui' },
    overrideAccess: true,
  })
}

test.afterAll(async () => {
  const payload = await getTestPayload()
  await payload.delete({ collection: 'artikel', where: { judul: { like: `Milik ${unik}` } }, overrideAccess: true })
  await payload.delete({ collection: 'produk', where: { nama: { like: `Milik ${unik}` } }, overrideAccess: true })
  await payload.delete({ collection: 'users', where: { email: { like: `${unik}-` } }, overrideAccess: true })
  await payload.delete({ collection: 'faq', where: { pertanyaan: { like: `Tanya ${unik}` } }, overrideAccess: true })
})

test('penulis mendaftar, ditolak panel sampai disetujui, lalu hanya melihat Artikel & Media miliknya', async ({ page }) => {
  const email = `${unik}-penulis@contoh.test`
  await isiDanKirim(page, { nama: 'Penulis Baru', email, peran: 'penulis' })
  await expect(page.getByRole('status')).toHaveText('Pendaftaran diterima. Akun Anda akan aktif setelah disetujui admin.')

  const payload = await getTestPayload()
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]
  expect(user).toMatchObject({ role: 'penulis', status: 'menunggu' })

  await masukAdmin(page, email)
  await expect(page.locator('input[name="password"], .login__form').first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  await expect(page.locator('a[href="/admin/collections/artikel"]')).toHaveCount(0)
  expect(page.url()).not.toMatch(/\/admin\/collections/)

  await setujui(email)
  const sampul = (await payload.find({ collection: 'media', limit: 1, overrideAccess: true })).docs[0]
  const penulisLain = (await payload.find({ collection: 'users', where: { role: { equals: 'penulis' }, email: { not_equals: email } }, limit: 1, overrideAccess: true })).docs[0]
  for (const [judul, penulis] of [[`Milik ${unik}`, user.id], [`Bukan Milik ${unik}`, penulisLain.id]] as const) {
    await payload.create({
      collection: 'artikel',
      data: { judul, sampul: sampul.id, penulis, status: 'terbit' } as never,
      overrideAccess: true,
    })
  }

  await masukAdmin(page, email)
  const nav = page.locator('nav')
  await expect(nav.locator('a[href="/admin/collections/artikel"]').first()).toBeVisible({ timeout: 30000 })
  await expect(nav.locator('a[href="/admin/collections/media"]').first()).toBeVisible()
  for (const s of ['produk', 'users', 'paket', 'faq', 'brief', 'laporan', 'kategori', 'jenis-produk']) {
    await expect(nav.locator(`a[href="/admin/collections/${s}"]`)).toHaveCount(0)
  }

  await page.goto('/admin/collections/artikel')
  await expect(page.getByText(`Milik ${unik}`, { exact: true }).first()).toBeVisible({ timeout: 30000 })
  await expect(page.getByText(`Bukan Milik ${unik}`)).toHaveCount(0)

  await page.goto('/admin/account')
  await expect(page.locator('input[name="email"]')).toHaveValue(email)
})

test('developer hanya melihat Produk & Media miliknya', async ({ page }) => {
  const email = `${unik}-dev@contoh.test`
  await isiDanKirim(page, { nama: 'Dev Baru', email, peran: 'developer' })
  await expect(page.getByRole('status')).toBeVisible()
  await setujui(email)

  const payload = await getTestPayload()
  const user = (await payload.find({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })).docs[0]
  const sampul = (await payload.find({ collection: 'media', limit: 1, overrideAccess: true })).docs[0]
  const jenis = (await payload.find({ collection: 'jenis-produk', limit: 1, overrideAccess: true })).docs[0]
  const devLain = (await payload.find({ collection: 'users', where: { role: { equals: 'developer' }, email: { not_equals: email } }, limit: 1, overrideAccess: true })).docs[0]
  for (const [nama, pemilik] of [[`Milik ${unik}`, user.id], [`Bukan Milik ${unik}`, devLain.id]] as const) {
    await payload.create({
      collection: 'produk',
      data: { nama, jenis: jenis.id, sampul: sampul.id, pemilik, status: 'terbit' },
      overrideAccess: true,
    })
  }

  await masukAdmin(page, email)
  const nav = page.locator('nav')
  await expect(nav.locator('a[href="/admin/collections/produk"]').first()).toBeVisible({ timeout: 30000 })
  await expect(nav.locator('a[href="/admin/collections/media"]').first()).toBeVisible()
  await expect(nav.locator('a[href="/admin/collections/artikel"]')).toHaveCount(0)

  await page.goto('/admin/collections/produk')
  await expect(page.getByText(`Milik ${unik}`, { exact: true }).first()).toBeVisible({ timeout: 30000 })
  await expect(page.getByText(`Bukan Milik ${unik}`)).toHaveCount(0)
})

test('email yang sudah terdaftar ditolak dan isian dipertahankan', async ({ page }) => {
  const email = `${unik}-dobel@contoh.test`
  await isiDanKirim(page, { nama: 'Pertama', email, peran: 'penulis' })
  await expect(page.getByRole('status')).toBeVisible()

  await isiDanKirim(page, { nama: 'Kedua', email, peran: 'penulis' })
  await expect(page.locator('p[role="alert"]')).toHaveText('Email sudah terdaftar')
  await expect(page.getByLabel('Nama', { exact: true })).toHaveValue('Kedua')
})

test('kontak menampilkan tombol WhatsApp dan form yang membuka wa.me', async ({ page }) => {
  await page.route('https://wa.me/**', (r) => r.fulfill({ status: 200, body: 'ok' }))
  await page.goto('/kontak')
  await expect(page.getByRole('link', { name: 'Chat WhatsApp' })).toHaveAttribute('href', 'https://wa.me/6281234567890')
  await page.getByLabel('Nama', { exact: true }).fill('Budi')
  await page.getByLabel('Pesan').fill('Tanya harga & paket')
  await page.getByRole('button', { name: 'Kirim lewat WhatsApp' }).click()
  await page.waitForURL(/^https:\/\/wa\.me\/6281234567890\?text=/)
  expect(decodeURIComponent(page.url())).toContain('Tanya harga & paket')
})

test('FAQ dirender terurut berdasar urutan', async ({ page }) => {
  const payload = await getTestPayload()
  for (const [pertanyaan, urutan] of [[`Tanya ${unik} B`, 2], [`Tanya ${unik} A`, 1]] as const) {
    await payload.create({ collection: 'faq', data: { pertanyaan, jawaban: 'Jawaban.', urutan }, overrideAccess: true })
  }
  await page.goto('/faq')
  const judul = await page.getByRole('heading', { level: 2 }).allTextContents()
  const a = judul.indexOf(`Tanya ${unik} A`)
  const b = judul.indexOf(`Tanya ${unik} B`)
  expect(a).toBeGreaterThanOrEqual(0)
  expect(b).toBeGreaterThan(a)
})

test('detail berita memuat metadata OG dan JSON-LD Article; detail game memuat VideoGame', async ({ page, request }) => {
  const payload = await getTestPayload()
  const artikel = (await payload.find({ collection: 'artikel', where: { slug: { equals: 'berita-satu' } }, overrideAccess: true })).docs[0]
  await page.goto('/berita/berita-satu')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https?:\/\/.+\/api\/media\/file\//)
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!)
  expect(ld['@type']).toBe('Article')
  expect(ld.headline).toBe(artikel.judul)

  await page.goto('/produk/game-unggulan')
  const ldGame = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!)
  expect(ldGame['@type']).toBe('VideoGame')

  await page.goto('/produk/template-toko')
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0)

  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('Disallow: /admin')
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain('/berita/berita-satu')
  expect(sitemap).not.toContain('kurasi-pilihan')
  expect(sitemap).not.toContain('berita-diturunkan')
})
