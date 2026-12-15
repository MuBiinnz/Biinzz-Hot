/**
 * Seed data pengembangan. JANGAN dijalankan di production.
 * Pakai: npm run seed:dev
 *
 * Membuat akun super-admin dev bila belum ada pengguna. Password dibuat acak dan
 * dicetak SEKALI ke terminal, tidak pernah disimpan di repo.
 */
import config from '@payload-config'
import { randomBytes } from 'crypto'
import { getPayload, type Payload } from 'payload'

import { pastikanKategoriAwal } from './kategori-awal'
import { pastikanLayananAwal } from './layanan-awal'
import { paragrafLexical } from './lexical'

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed dev menolak berjalan di production.')
  }
  const payload = await getPayload({ config })

  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs > 0) {
    payload.logger.info(`Seed dilewati: sudah ada ${totalDocs} pengguna.`)
  } else {
    const email = process.env.SEED_ADMIN_EMAIL || 'admin@biinzzhot.local'
    const password = randomBytes(12).toString('base64url')
    await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { name: 'Super Admin Dev', email, password, role: 'super-admin', status: 'aktif' },
    })
    // Sengaja ke stdout langsung (bukan logger), karena logger menyensor key "password".
    process.stdout.write(
      `\nSuper-admin dev dibuat:\n  email   : ${email}\n  password: ${password}\n\n`,
    )
  }

  await payload.updateGlobal({
    slug: 'site-settings',
    overrideAccess: true,
    data: {
      siteName: 'BiinzzHot',
      tagline: 'Berita gaming & teknologi, serta jasa website dan aplikasi.',
    },
  })
  const kategori = await pastikanKategoriAwal(payload)
  await seedArtikelContoh(
    payload,
    kategori.map((k) => k.id),
  )
  await pastikanLayananAwal(payload, true)
  payload.logger.info('Seed dev selesai.')
}

/**
 * Artikel contoh khusus dev, ditandai jelas sebagai contoh agar tidak tertukar dengan berita asli.
 * Hanya dibuat bila belum ada artikel sama sekali.
 */
async function seedArtikelContoh(payload: Payload, idKategori: number[]) {
  const { totalDocs } = await payload.count({ collection: 'articles', overrideAccess: true })
  if (totalDocs > 0) return
  const { docs } = await payload.find({
    collection: 'users',
    overrideAccess: true,
    where: { role: { equals: 'super-admin' } },
    limit: 1,
  })
  const penulis = docs[0]
  if (!penulis) return

  const isi = paragrafLexical(
    'Ini artikel contoh untuk pengembangan, bukan berita sungguhan.',
    'Dipakai untuk mengecek daftar berita, halaman kategori, paginasi, dan tampilan artikel.',
  )
  const contoh = [
    { title: 'Contoh dev: artikel berita terbit', status: 'published' as const },
    { title: 'Contoh dev: artikel bersponsor', status: 'published' as const, sponsored: true },
    { title: 'Contoh dev: artikel masih draft', status: 'draft' as const },
  ]
  for (const [i, a] of contoh.entries()) {
    await payload.create({
      collection: 'articles',
      overrideAccess: true,
      data: {
        ...a,
        excerpt: 'Artikel contoh untuk pengembangan.',
        body: isi,
        author: penulis.id,
        category: idKategori[i % idKategori.length],
      },
    })
  }
}

// Top-level await: `payload run` hanya meng-import file ini lalu keluar,
// jadi seed harus selesai sebelum import selesai. Error diteruskan ke runner (exit 1).
await main()
