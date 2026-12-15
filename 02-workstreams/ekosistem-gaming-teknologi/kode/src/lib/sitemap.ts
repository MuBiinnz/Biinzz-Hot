import config from '@payload-config'
import { getPayload } from 'payload'

import { denganCache } from './cache'
import { SLUG_HALAMAN, type SlugHalaman } from './perusahaan/halaman'

export interface EntriSitemap {
  path: string
  diubah?: string
}

const STATIS = ['/', '/berita', '/layanan', '/portofolio', '/kontak', '/pasang-iklan']

/** Batas aman satu file sitemap (protokol: maks. 50.000 URL). */
const MAKS_ARTIKEL = 45_000

/**
 * Semua URL publik untuk sitemap. Semua query berjalan sebagai visitor (`overrideAccess: false`),
 * jadi draft, artikel terjadwal yang belum tayang, dan konten belum terbit tidak ikut.
 * Kategori, tag, dan penulis hanya dimasukkan bila punya minimal satu artikel publik.
 */
export const ambilEntriSitemap = denganCache('sitemap', async (): Promise<EntriSitemap[]> => {
  const payload = await getPayload({ config })
  const visitor = { overrideAccess: false, depth: 0, pagination: false } as const

  const [artikel, layanan, portofolio, halaman] = await Promise.all([
    payload.find({
      collection: 'articles',
      ...visitor,
      pagination: true,
      limit: MAKS_ARTIKEL,
      sort: '-publishedAt',
      select: { slug: true, updatedAt: true, category: true, tags: true, author: true },
    }),
    payload.find({ collection: 'services', ...visitor, select: { slug: true, updatedAt: true } }),
    payload.find({
      collection: 'portfolio-items',
      ...visitor,
      select: { slug: true, updatedAt: true },
    }),
    payload.find({ collection: 'pages', ...visitor, select: { slug: true, updatedAt: true } }),
  ])

  const idKategori = new Set<number>()
  const idTag = new Set<number>()
  const idPenulis = new Set<number>()
  for (const a of artikel.docs) {
    if (typeof a.category === 'number') idKategori.add(a.category)
    for (const t of a.tags ?? []) if (typeof t === 'number') idTag.add(t)
    if (typeof a.author === 'number') idPenulis.add(a.author)
  }

  const [kategori, tag, penulis] = await Promise.all([
    idKategori.size
      ? payload.find({
          collection: 'categories',
          ...visitor,
          where: { id: { in: [...idKategori] } },
          select: { slug: true },
        })
      : null,
    idTag.size
      ? payload.find({
          collection: 'tags',
          ...visitor,
          where: { id: { in: [...idTag] } },
          select: { slug: true },
        })
      : null,
    // Data user tidak bisa dibaca visitor; hanya slug penulis yang diambil.
    idPenulis.size
      ? payload.find({
          collection: 'users',
          overrideAccess: true,
          depth: 0,
          pagination: false,
          where: { id: { in: [...idPenulis] } },
          select: { slugPenulis: true },
        })
      : null,
  ])

  const halamanDikenal = (s: string): s is SlugHalaman => s in SLUG_HALAMAN

  return [
    ...STATIS.map((path) => ({ path })),
    ...artikel.docs.map((a) => ({ path: `/berita/${a.slug}`, diubah: a.updatedAt })),
    ...(kategori?.docs ?? []).map((k) => ({ path: `/kategori/${k.slug}` })),
    ...(tag?.docs ?? []).map((t) => ({ path: `/tag/${t.slug}` })),
    ...(penulis?.docs ?? [])
      .filter((u) => u.slugPenulis)
      .map((u) => ({ path: `/penulis/${u.slugPenulis}` })),
    ...layanan.docs.map((l) => ({ path: `/layanan/${l.slug}`, diubah: l.updatedAt })),
    ...portofolio.docs.map((p) => ({ path: `/portofolio/${p.slug}`, diubah: p.updatedAt })),
    ...halaman.docs.flatMap((h) =>
      h.slug && halamanDikenal(h.slug) ? [{ path: `/${h.slug}`, diubah: h.updatedAt }] : [],
    ),
  ]
})
