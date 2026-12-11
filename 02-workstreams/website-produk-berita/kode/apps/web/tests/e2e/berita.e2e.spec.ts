import { expect, test } from '@playwright/test'
import { getTestPayload } from '../helpers/payload'

const kartu = (page: import('@playwright/test').Page) => page.locator('main a[href^="/berita/"]')

test('daftar berita: 12 per halaman, paginasi, filter kategori, pencarian', async ({ page }) => {
  await page.goto('/berita')
  await expect(kartu(page)).toHaveCount(12)
  await expect(page.getByText('Berita Satu')).toBeVisible()
  await expect(page.getByText('Berita Diturunkan')).toHaveCount(0)
  await expect(page.getByText('Berita Menunggu')).toHaveCount(0)
  await expect(kartu(page).first().locator('img')).toBeVisible()

  await page.getByRole('link', { name: 'Berikutnya' }).click()
  await expect(page).toHaveURL(/halaman=2/)
  await expect(kartu(page)).toHaveCount(4)
  await page.getByRole('link', { name: 'Sebelumnya' }).click()
  await expect(kartu(page)).toHaveCount(12)

  await page.goto('/berita?kategori=kabar-game')
  await expect(kartu(page)).toHaveCount(3)
  await expect(page.getByRole('link', { name: 'Berita Dua' })).toBeVisible()

  await page.goto('/berita?q=Arsip 03')
  await expect(kartu(page)).toHaveCount(1)
  await page.goto('/berita?q=ringkasan arsip 04')
  await expect(kartu(page)).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Arsip 04' })).toBeVisible()
})

test('artikel tidak terbit: tidak ada di daftar dan detail 404', async ({ page }) => {
  const payload = await getTestPayload()
  for (const judul of ['Berita Diturunkan', 'Berita Menunggu']) {
    const { docs } = await payload.find({ collection: 'artikel', where: { judul: { equals: judul } }, overrideAccess: true })
    const res = await page.goto(`/berita/${docs[0].slug}`)
    expect(res?.status()).toBe(404)
  }
  expect((await page.goto('/berita/tidak-ada'))?.status()).toBe(404)
})

test('detail artikel: penulis, produk terkait, tanpa chunk three', async ({ page }) => {
  const dimuat: string[] = []
  page.on('request', (r) => dimuat.push(r.url()))
  await page.goto('/berita')
  await page.getByRole('link', { name: 'Berita Satu' }).click()
  await expect(page.getByRole('heading', { name: 'Berita Satu' })).toBeVisible()
  await expect(page.getByText('Isi lengkap berita satu.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Penulis Contoh' })).toHaveAttribute('href', /^\/penulis\//)
  await expect(page.getByRole('link', { name: /Game Unggulan/ })).toHaveAttribute('href', '/produk/game-unggulan')
  expect(dimuat.filter((u) => /three/i.test(u))).toEqual([])
})

test('artikel dengan paket terkait menampilkan CTA brief', async ({ page }) => {
  await page.goto('/berita/berita-dua')
  const cta = page.getByRole('link', { name: /brief/i })
  await expect(cta).toHaveAttribute('href', /^\/jasa-web\/brief\?paket=\d+$/)
})

test('artikel kurasi: label dan tautan sumber', async ({ page }) => {
  await page.goto('/berita/kurasi-pilihan')
  await expect(page.getByText('Kurasi', { exact: true })).toBeVisible()
  const sumber = page.getByRole('link', { name: /sumber/i })
  await expect(sumber).toHaveAttribute('href', 'https://sumber.example.test/berita')
  await expect(sumber).toHaveAttribute('rel', 'nofollow noopener')
})

test('profil penulis: bio dan artikel, tanpa data privat; non-penulis 404', async ({ page }) => {
  await page.goto('/berita/berita-satu')
  await page.getByRole('link', { name: 'Penulis Contoh' }).click()
  // Rute profil dikompilasi saat pertama diakses di mode dev; beri waktu seperti tes navigasi lain.
  await expect(page).toHaveURL(/\/penulis\/[^/]+$/, { timeout: 30000 })
  await expect(page.getByRole('heading', { name: 'Penulis Contoh' })).toBeVisible()
  await expect(page.getByText('Menulis soal game.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Berita Satu' })).toBeVisible()
  await expect(page.getByText('Berita Diturunkan')).toHaveCount(0)
  expect(await page.content()).not.toContain('@contoh.test')

  expect((await page.goto('/penulis/tidak-ada'))?.status()).toBe(404)
})

test('laporkan artikel: tersimpan; target tidak publik ditolak', async ({ page }) => {
  await page.goto('/berita/berita-satu')
  await page.getByRole('button', { name: 'Laporkan' }).click()
  await page.getByLabel('Alasan').fill('Konten menyesatkan')
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 30000 })
  await page.getByRole('button', { name: 'Kirim laporan' }).click()
  await expect(page.getByText('Terima kasih, laporan Anda kami terima')).toBeVisible()

  const payload = await getTestPayload()
  const { docs: artikel } = await payload.find({ collection: 'artikel', where: { slug: { equals: 'berita-satu' } }, overrideAccess: true })
  const { docs } = await payload.find({ collection: 'laporan', overrideAccess: true })
  expect(docs).toHaveLength(1)
  expect(docs[0]).toMatchObject({ jenisTarget: 'artikel', idTarget: String(artikel[0].id), alasan: 'Konten menyesatkan', status: 'baru' })
})

test('laporan ke artikel yang tidak terbit ditolak', async ({ page }) => {
  const payload = await getTestPayload()
  const { docs } = await payload.find({ collection: 'artikel', where: { status: { equals: 'diturunkan' } }, overrideAccess: true })
  const sebelum = (await payload.count({ collection: 'laporan', overrideAccess: true })).totalDocs
  // Tombol hanya ada di halaman publik; panggil action lewat halaman produk dengan idTarget dimanipulasi.
  await page.goto('/produk/game-unggulan')
  await page.getByRole('button', { name: 'Laporkan' }).click()
  await page.evaluate((id) => {
    const el = document.querySelector<HTMLInputElement>('input[name="idTarget"]')!
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, id)
  }, String(docs[0].id))
  await page.locator('input[name="jenisTarget"]').evaluate((el: HTMLInputElement) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, 'artikel')
  })
  await page.getByLabel('Alasan').fill('Uji')
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue('', { timeout: 30000 })
  await page.getByRole('button', { name: 'Kirim laporan' }).click()
  await expect(page.locator('p[role="alert"]')).toHaveText('Konten yang dilaporkan tidak ditemukan.')
  expect((await payload.count({ collection: 'laporan', overrideAccess: true })).totalDocs).toBe(sebelum)
})

test('halaman ekstrem dibatasi: 1e21 jadi halaman 1, 999 menampilkan kosong dengan tautan kembali', async ({ page }) => {
  const res1 = await page.goto('/berita?halaman=1e21')
  expect(res1?.status()).toBe(200)
  await expect(kartu(page)).toHaveCount(12)

  const res2 = await page.goto('/berita?halaman=999')
  expect(res2?.status()).toBe(200)
  await expect(kartu(page)).toHaveCount(0)
  const kembali = page.getByRole('link', { name: /kembali ke halaman 1/i })
  await expect(kembali).toBeVisible()
  await kembali.click()
  await expect(kartu(page)).toHaveCount(12)

  expect((await page.goto('/berita?halaman=99999999999999999999999'))?.status()).toBe(200)
  expect((await page.goto('/berita?halaman=abc'))?.status()).toBe(200)
  expect((await page.goto(`/berita?q=${'a'.repeat(500)}`))?.status()).toBe(200)
})
