import config from '@payload-config'
import { getPayload } from 'payload'
import type { Artikel, JenisProduk, Kategori, Paket, Produk, User } from '@/payload-types'

// Semua pembacaan memakai overrideAccess bawaan Local API, jadi filter status ditulis eksplisit.
const TERBIT = { equals: 'terbit' } as const

const FIELD_PUBLIK_USER = { nama: true, slug: true, foto: true, namaStudio: true, bio: true } as const

export type DeveloperPublik = Pick<User, 'id' | 'nama' | 'slug' | 'foto' | 'namaStudio' | 'bio'>

const publik = (u: DeveloperPublik): DeveloperPublik => ({
  id: u.id,
  nama: u.nama,
  slug: u.slug,
  foto: u.foto,
  namaStudio: u.namaStudio,
  bio: u.bio,
})

export type ProdukPublik = Omit<Produk, 'pemilik'> & { pemilik: DeveloperPublik | null }

const rapikanProduk = (p: Produk): ProdukPublik => ({
  ...p,
  pemilik: typeof p.pemilik === 'object' && p.pemilik ? publik(p.pemilik) : null,
})

const ambilPayload = () => getPayload({ config })

export async function ambilProdukUnggulan(limit: number): Promise<ProdukPublik[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'produk',
    where: { and: [{ status: TERBIT }, { unggulan: { equals: true } }] },
    sort: '-createdAt',
    limit,
    depth: 1,
    populate: { users: FIELD_PUBLIK_USER },
  })
  return docs.map(rapikanProduk)
}

export async function ambilJenisProduk(): Promise<JenisProduk[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({ collection: 'jenis-produk', sort: 'createdAt', limit: 50, depth: 0 })
  return docs
}

export async function ambilProduk(opsi: { jenis?: string } = {}): Promise<ProdukPublik[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'produk',
    where: {
      and: [{ status: TERBIT }, ...(opsi.jenis ? [{ 'jenis.slug': { equals: opsi.jenis } }] : [])],
    },
    sort: '-createdAt',
    limit: 100,
    depth: 1,
    populate: { users: FIELD_PUBLIK_USER },
  })
  return docs.map(rapikanProduk)
}

export async function ambilProdukBySlug(slug: string): Promise<ProdukPublik | null> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'produk',
    where: { and: [{ slug: { equals: slug } }, { status: TERBIT }] },
    limit: 1,
    depth: 2,
    populate: { users: FIELD_PUBLIK_USER, 'model-3d': { url: true, alt: true, filename: true } },
  })
  return docs[0] ? rapikanProduk(docs[0]) : null
}

export async function ambilDeveloperBySlug(
  slug: string,
): Promise<{ developer: DeveloperPublik; produk: ProdukPublik[] } | null> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'users',
    where: { and: [{ slug: { equals: slug } }, { role: { equals: 'developer' } }, { status: { equals: 'disetujui' } }] },
    limit: 1,
    depth: 1,
    select: FIELD_PUBLIK_USER,
  })
  const user = docs[0]
  if (!user) return null
  const { docs: produk } = await payload.find({
    collection: 'produk',
    where: { and: [{ pemilik: { equals: user.id } }, { status: TERBIT }] },
    sort: '-createdAt',
    limit: 100,
    depth: 1,
    populate: { users: FIELD_PUBLIK_USER },
  })
  return { developer: publik(user), produk: produk.map(rapikanProduk) }
}

export async function ambilArtikelTerbaru(limit: number): Promise<Artikel[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'artikel',
    where: { status: TERBIT },
    sort: '-tanggalTerbit',
    limit,
    depth: 1,
    select: { judul: true, slug: true, sampul: true, ringkasan: true, tanggalTerbit: true },
  })
  return docs as Artikel[]
}

export const ARTIKEL_PER_HALAMAN = 12
export const HALAMAN_MAKS = 1000

// Bilangan bulat 1..HALAMAN_MAKS; NaN/Infinity/notasi ilmiah besar menjadi 1 atau dibatasi.
export const batasiHalaman = (n: number | undefined): number =>
  Number.isFinite(n) ? Math.min(HALAMAN_MAKS, Math.max(1, Math.floor(n as number))) : 1

const FIELD_PUBLIK_PENULIS = { ...FIELD_PUBLIK_USER, role: true } as const

export type PenulisPublik = Pick<User, 'id' | 'nama' | 'slug' | 'foto' | 'bio' | 'role'>

const publikPenulis = (u: PenulisPublik): PenulisPublik => ({
  id: u.id,
  nama: u.nama,
  slug: u.slug,
  foto: u.foto,
  bio: u.bio,
  role: u.role,
})

export type ArtikelPublik = Omit<Artikel, 'penulis' | 'produkTerkait' | 'paketTerkait'> & {
  penulis: PenulisPublik | null
  produkTerkait: ProdukPublik | null
  paketTerkait: Paket | null
}

export async function ambilKategori(): Promise<Kategori[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({ collection: 'kategori', sort: 'nama', limit: 100, depth: 0 })
  return docs
}

export async function ambilArtikel(
  opsi: { kategori?: string; q?: string; halaman?: number } = {},
): Promise<{ docs: Artikel[]; halaman: number; totalHalaman: number }> {
  const payload = await ambilPayload()
  const q = opsi.q?.trim().slice(0, 100)
  const { docs, page, totalPages } = await payload.find({
    collection: 'artikel',
    where: {
      and: [
        { status: TERBIT },
        ...(opsi.kategori ? [{ 'kategori.slug': { equals: opsi.kategori } }] : []),
        ...(q ? [{ or: [{ judul: { like: q } }, { ringkasan: { like: q } }] }] : []),
      ],
    },
    sort: '-tanggalTerbit',
    limit: ARTIKEL_PER_HALAMAN,
    page: batasiHalaman(opsi.halaman),
    depth: 1,
    select: { judul: true, slug: true, sampul: true, ringkasan: true, tanggalTerbit: true, kategori: true },
    populate: { kategori: { nama: true, slug: true } },
  })
  return { docs: docs as Artikel[], halaman: page ?? 1, totalHalaman: totalPages }
}

export async function ambilArtikelBySlug(slug: string): Promise<ArtikelPublik | null> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'artikel',
    where: { and: [{ slug: { equals: slug } }, { status: TERBIT }] },
    limit: 1,
    depth: 2,
    populate: { users: FIELD_PUBLIK_PENULIS },
  })
  const a = docs[0]
  if (!a) return null
  const produk = typeof a.produkTerkait === 'object' && a.produkTerkait?.status === 'terbit' ? a.produkTerkait : null
  return {
    ...a,
    penulis: typeof a.penulis === 'object' && a.penulis ? publikPenulis(a.penulis) : null,
    produkTerkait: produk ? rapikanProduk(produk) : null,
    paketTerkait: typeof a.paketTerkait === 'object' ? a.paketTerkait : null,
  }
}

export async function ambilPenulisBySlug(
  slug: string,
): Promise<{ penulis: PenulisPublik; artikel: Artikel[] } | null> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({
    collection: 'users',
    where: {
      and: [{ slug: { equals: slug } }, { role: { in: ['penulis', 'developer'] } }, { status: { equals: 'disetujui' } }],
    },
    limit: 1,
    depth: 1,
    select: FIELD_PUBLIK_PENULIS,
  })
  const user = docs[0]
  if (!user) return null
  const { docs: artikel } = await payload.find({
    collection: 'artikel',
    where: { and: [{ penulis: { equals: user.id } }, { status: TERBIT }] },
    sort: '-tanggalTerbit',
    limit: 100,
    depth: 1,
    select: { judul: true, slug: true, sampul: true, ringkasan: true, tanggalTerbit: true },
  })
  return { penulis: publikPenulis(user), artikel: artikel as Artikel[] }
}

export type EntriSitemap = { slug: string; diperbarui: string }

export async function ambilEntriSitemap(): Promise<{
  artikel: EntriSitemap[]
  produk: EntriSitemap[]
  developer: EntriSitemap[]
  penulis: EntriSitemap[]
}> {
  const payload = await ambilPayload()
  const ambil = async (collection: 'artikel' | 'produk' | 'users', where: object) => {
    const { docs } = await payload.find({
      collection,
      where: where as never,
      limit: 1000,
      depth: 0,
      pagination: false,
      select: { slug: true, updatedAt: true } as never,
    })
    return (docs as { slug?: string | null; updatedAt: string }[])
      .filter((d) => d.slug)
      .map((d) => ({ slug: d.slug!, diperbarui: d.updatedAt }))
  }
  const disetujui = { status: { equals: 'disetujui' } }
  const [artikel, produk, developer, penulis] = await Promise.all([
    ambil('artikel', { and: [{ status: TERBIT }, { jenis: { not_equals: 'kurasi' } }] }),
    ambil('produk', { status: TERBIT }),
    ambil('users', { and: [disetujui, { role: { equals: 'developer' } }] }),
    ambil('users', { and: [disetujui, { role: { equals: 'penulis' } }] }),
  ])
  return { artikel, produk, developer, penulis }
}

export async function ambilBeranda(): Promise<{
  judulHero: string
  modelShowcase: { url: string; alt: string } | null
}> {
  const payload = await ambilPayload()
  const beranda = await payload.findGlobal({ slug: 'beranda', depth: 1 })
  const model = typeof beranda.modelShowcase === 'object' ? beranda.modelShowcase : null
  return {
    judulHero: beranda.judulHero || 'Biinzz',
    modelShowcase: model?.url ? { url: model.url, alt: model.alt } : null,
  }
}

export async function ambilFaq(): Promise<{ id: number; pertanyaan: string; jawaban: string }[]> {
  const payload = await ambilPayload()
  const { docs } = await payload.find({ collection: 'faq', sort: ['urutan', 'createdAt'], limit: 200, depth: 0, pagination: false })
  return docs
}
