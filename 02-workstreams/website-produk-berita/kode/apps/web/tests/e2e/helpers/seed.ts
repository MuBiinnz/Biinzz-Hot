import type { Payload } from 'payload'
import type { Artikel, Media, Paket, Produk, User } from '@/payload-types'
import { seedJenisProduk } from '@/collections/JenisProduk'
import { bersihkan, buatUser } from '../../helpers/payload'

export const DEMO_ORIGIN = 'https://demo.example.test'

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

const lexical = (teks: string) => ({
  root: {
    type: 'root',
    version: 1,
    direction: 'ltr' as const,
    format: '' as const,
    indent: 0,
    children: [
      {
        type: 'paragraph',
        version: 1,
        direction: 'ltr',
        format: '',
        indent: 0,
        children: [{ type: 'text', version: 1, text: teks, format: 0, detail: 0, mode: 'normal', style: '' }],
      },
    ],
  },
})

export type HasilSeed = {
  paket: Paket[]
  developer: User
  produk: { gameUnggulan: Produk; gameTanpaDemo: Produk; gameDiturunkan: Produk; template: Produk }
  artikel: Artikel[]
  penulis: User
}

export async function seedE2E(payload: Payload): Promise<HasilSeed> {
  // Validasi demoUrl membaca env ini; proses global-setup tidak memakai env webServer.
  process.env.DEMO_ORIGIN = DEMO_ORIGIN
  await bersihkan(payload)
  // Global tidak ikut dibersihkan; tes int (model-3d) bisa meninggalkan judul/model lain.
  await payload.updateGlobal({ slug: 'beranda', data: { judulHero: 'Biinzz', modelShowcase: null }, overrideAccess: true })
  await seedJenisProduk(payload)
  await buatUser(payload, { role: 'admin' })
  const paket: Paket[] = []
  for (const [urutan, p] of [
    { nama: 'Paket Mulai', hargaMulai: 1500000, fitur: ['Satu halaman', 'Desain responsif'] },
    { nama: 'Paket Bisnis', hargaMulai: 4500000, fitur: ['Lima halaman', 'Formulir kontak'] },
  ].entries()) {
    paket.push(
      await payload.create({
        collection: 'paket',
        data: { nama: p.nama, hargaMulai: p.hargaMulai, fitur: p.fitur.map((teks) => ({ teks })), urutan },
        overrideAccess: true,
      }),
    )
  }

  const buatMedia = (alt: string): Promise<Media> =>
    payload.create({
      collection: 'media',
      data: { alt },
      file: { data: PNG_1X1, mimetype: 'image/png', name: `${alt.toLowerCase().replace(/\W+/g, '-')}.png`, size: PNG_1X1.length },
      overrideAccess: true,
    })
  const sampul = await buatMedia('Sampul contoh')

  const developer = await buatUser(payload, {
    role: 'developer',
    nama: 'Dev Contoh',
    namaStudio: 'Studio Contoh',
    bio: 'Studio game kecil.',
  })

  const jenis = async (slug: string) =>
    (
      await payload.find({
        collection: 'jenis-produk',
        where: { slug: { equals: slug } },
        limit: 1,
        overrideAccess: true,
      })
    ).docs[0].id

  const buatProduk = async (data: Partial<Produk> & Pick<Produk, 'nama'>, slugJenis: string) =>
    payload.create({
      collection: 'produk',
      data: { jenis: await jenis(slugJenis), sampul: sampul.id, pemilik: developer.id, status: 'terbit', ...data },
      overrideAccess: true,
    })

  const gameUnggulan = await buatProduk(
    {
      nama: 'Game Unggulan',
      unggulan: true,
      deskripsi: lexical('Petualangan seru di dunia kotak.') as Produk['deskripsi'],
      spesifikasi: [
        { label: 'Ukuran', nilai: '120 MB' },
        { label: 'Versi Android', nilai: '8.0 ke atas' },
      ],
      galeri: [{ gambar: (await buatMedia('Cuplikan satu')).id }],
      trailerUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      tautanToko: [
        { platform: 'itch-io', url: 'https://contoh.itch.io/game' },
        { platform: 'play-store', url: 'https://play.google.com/store/apps/details?id=com.contoh.game' },
      ],
      demoUrl: `${DEMO_ORIGIN}/game/`,
    },
    'game',
  )
  const gameTanpaDemo = await buatProduk({ nama: 'Game Tanpa Demo' }, 'game')
  const gameDiturunkan = await buatProduk({ nama: 'Game Diturunkan', status: 'diturunkan' }, 'game')
  const template = await buatProduk({ nama: 'Template Toko' }, 'template')

  const penulis = await buatUser(payload, { role: 'penulis', nama: 'Penulis Contoh', bio: 'Menulis soal game.' })
  const kategoriGame = await payload.create({ collection: 'kategori', data: { nama: 'Kabar Game' }, overrideAccess: true })
  const kategoriTips = await payload.create({ collection: 'kategori', data: { nama: 'Tips Web' }, overrideAccess: true })

  const buatArtikel = (data: Partial<Artikel> & Pick<Artikel, 'judul'>): Promise<Artikel> =>
    payload.create({
      collection: 'artikel',
      data: {
        sampul: sampul.id,
        ringkasan: `Ringkasan ${data.judul}`,
        penulis: penulis.id,
        jenis: 'biasa',
        status: 'terbit',
        tanggalTerbit: new Date(Date.UTC(2026, 11, 1)).toISOString(),
        ...data,
      },
      overrideAccess: true,
    })

  const artikel: Artikel[] = []
  for (const [i, judul] of ['Berita Satu', 'Berita Dua', 'Berita Tiga'].entries()) {
    artikel.push(
      await buatArtikel({
        judul,
        kategori: kategoriGame.id,
        tanggalTerbit: new Date(Date.UTC(2026, 11, 1 + i)).toISOString(),
        ...(i === 0 ? { konten: lexical('Isi lengkap berita satu.') as Artikel['konten'], produkTerkait: gameUnggulan.id } : {}),
        ...(i === 1 ? { paketTerkait: paket[0].id } : {}),
      }),
    )
  }
  // 12 arsip lebih lama dari tiga berita di atas: total 16 terbit (dengan kurasi) = 2 halaman.
  for (let i = 1; i <= 12; i++) {
    artikel.push(
      await buatArtikel({
        judul: `Arsip ${String(i).padStart(2, '0')}`,
        kategori: kategoriTips.id,
        tanggalTerbit: new Date(Date.UTC(2026, 10, i)).toISOString(),
      }),
    )
  }
  artikel.push(
    await buatArtikel({
      judul: 'Kurasi Pilihan',
      jenis: 'kurasi',
      sumberUrl: 'https://sumber.example.test/berita',
      tanggalTerbit: new Date(Date.UTC(2026, 9, 1)).toISOString(),
    }),
    await buatArtikel({ judul: 'Berita Diturunkan', status: 'diturunkan' }),
    await buatArtikel({ judul: 'Berita Menunggu', status: 'menunggu-persetujuan', jenis: 'bersponsor' }),
  )

  return { paket, developer, penulis, produk: { gameUnggulan, gameTanpaDemo, gameDiturunkan, template }, artikel }
}
