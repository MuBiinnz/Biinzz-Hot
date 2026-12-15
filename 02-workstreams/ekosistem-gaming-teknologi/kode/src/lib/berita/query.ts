import config from '@payload-config'
import { getPayload, type Where } from 'payload'

import { UKURAN_HALAMAN } from '@/domain/editorial/paginasi'
import { denganCache } from '@/lib/cache'
import type { Article, Category, Media, Tag, User } from '@/payload-types'

/** Field yang dibutuhkan kartu artikel; sisanya tidak diambil. */
const FIELD_KARTU = {
  title: true,
  slug: true,
  excerpt: true,
  featuredImage: true,
  category: true,
  publishedAt: true,
  readingTime: true,
  sponsored: true,
} as const

export type ArtikelKartu = Pick<
  Article,
  | 'id'
  | 'title'
  | 'slug'
  | 'excerpt'
  | 'featuredImage'
  | 'category'
  | 'publishedAt'
  | 'readingTime'
  | 'sponsored'
>

export interface HasilDaftar {
  artikel: ArtikelKartu[]
  halaman: number
  totalHalaman: number
  totalArtikel: number
}

/**
 * Daftar artikel untuk pengunjung. Selalu dijalankan sebagai visitor (`overrideAccess: false`,
 * tanpa user), jadi aturan visibilitas di access koleksi yang menentukan, bukan query ini.
 */
export async function ambilDaftarArtikelLangsung({
  halaman,
  where,
  limit = UKURAN_HALAMAN,
}: {
  halaman: number
  where?: Where
  limit?: number
}): Promise<HasilDaftar> {
  const payload = await getPayload({ config })
  const hasil = await payload.find({
    collection: 'articles',
    overrideAccess: false,
    where,
    sort: '-publishedAt',
    page: halaman,
    limit,
    depth: 1,
    select: FIELD_KARTU,
  })
  return {
    artikel: hasil.docs as ArtikelKartu[],
    halaman: hasil.page ?? halaman,
    totalHalaman: hasil.totalPages,
    totalArtikel: hasil.totalDocs,
  }
}

/** Versi ber-cache untuk daftar tetap (berita, kategori, tag, penulis, beranda). Pencarian memakai versi langsung. */
export const ambilDaftarArtikel = denganCache('daftar-artikel', ambilDaftarArtikelLangsung)

async function cariSatu<K extends 'categories' | 'tags'>(collection: K, slug: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection,
    overrideAccess: false,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  return docs[0] ?? null
}

export const ambilKategori = denganCache(
  'kategori',
  (slug: string) => cariSatu('categories', slug) as Promise<Category | null>,
)
export const ambilTag = denganCache(
  'tag',
  (slug: string) => cariSatu('tags', slug) as Promise<Tag | null>,
)

/** Artikel publik lewat slug (visitor). Draft, slug salah, atau jadwal belum tiba menghasilkan null. */
export const ambilArtikel = denganCache(
  'artikel',
  async (slug: string): Promise<Article | null> => {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'articles',
      overrideAccess: false,
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
    })
    return docs[0] ?? null
  },
)

/** Maks. 3 artikel publik lain di kategori yang sama, terbaru dulu. */
export async function ambilArtikelTerkait(artikel: Pick<Article, 'id' | 'category'>) {
  const idKategori = typeof artikel.category === 'object' ? artikel.category?.id : artikel.category
  if (!idKategori) return []
  // Kunci cache cukup id + kategori, bukan seluruh dokumen artikel.
  const hasil = await ambilDaftarArtikel({
    halaman: 1,
    limit: 3,
    where: { and: [{ category: { equals: idKategori } }, { id: { not_equals: artikel.id } }] },
  })
  return hasil.artikel
}

/**
 * Data penulis yang boleh tampil publik. Koleksi users tertutup untuk visitor, jadi dibaca
 * dengan overrideAccess, tetapi HANYA field publik ini (tanpa email, peran, atau status).
 */
const FIELD_PENULIS_PUBLIK = { name: true, slugPenulis: true, bio: true, avatar: true } as const

export type PenulisPublik = Pick<User, 'id' | 'name' | 'slugPenulis' | 'bio'> & {
  avatar?: Media | number | null
}

export async function ambilPenulisPublik(
  penulis: Article['author'],
): Promise<PenulisPublik | null> {
  const id = typeof penulis === 'object' ? penulis?.id : penulis
  if (id == null) return null
  return ambilPenulisPublikDariId(id)
}

const ambilPenulisPublikDariId = denganCache('penulis-id', async (id: number) => {
  const payload = await getPayload({ config })
  try {
    const u = await payload.findByID({
      collection: 'users',
      id,
      overrideAccess: true,
      depth: 1,
      select: FIELD_PENULIS_PUBLIK,
    })
    return u as PenulisPublik
  } catch {
    return null
  }
})

/** Profil penulis lewat slug. Hanya ada bila penulis punya minimal satu artikel publik. */
export const ambilPenulisDariSlug = denganCache(
  'penulis-slug',
  async (slug: string): Promise<PenulisPublik | null> => {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection: 'users',
      overrideAccess: true,
      where: { slugPenulis: { equals: slug } },
      limit: 1,
      depth: 1,
      select: FIELD_PENULIS_PUBLIK,
    })
    const penulis = docs[0] as PenulisPublik | undefined
    if (!penulis) return null
    const { totalDocs } = await payload.count({
      collection: 'articles',
      overrideAccess: false,
      where: { author: { equals: penulis.id } },
    })
    return totalDocs > 0 ? penulis : null
  },
)
