import config from '@payload-config'
import { getPayload, type Where } from 'payload'

import { UKURAN_HALAMAN } from '@/domain/editorial/paginasi'
import type { Article, Category, Tag } from '@/payload-types'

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
export async function ambilDaftarArtikel({
  halaman,
  where,
}: {
  halaman: number
  where?: Where
}): Promise<HasilDaftar> {
  const payload = await getPayload({ config })
  const hasil = await payload.find({
    collection: 'articles',
    overrideAccess: false,
    where,
    sort: '-publishedAt',
    page: halaman,
    limit: UKURAN_HALAMAN,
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

export const ambilKategori = (slug: string) =>
  cariSatu('categories', slug) as Promise<Category | null>
export const ambilTag = (slug: string) => cariSatu('tags', slug) as Promise<Tag | null>
