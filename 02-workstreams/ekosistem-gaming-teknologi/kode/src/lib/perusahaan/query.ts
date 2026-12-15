import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import { denganCache } from '@/lib/cache'
import { logger } from '@/lib/logger'
import type { Page, PortfolioItem, Service } from '@/payload-types'

import { SLUG_HALAMAN, type SlugHalaman } from './halaman'

const payloadSitus = () => getPayload({ config })

/** Semua query di sini berjalan sebagai visitor: access koleksi hanya meloloskan yang published. */
export const daftarLayanan = denganCache('layanan-daftar', async (): Promise<Service[]> => {
  const payload = await payloadSitus()
  const { docs } = await payload.find({
    collection: 'services',
    overrideAccess: false,
    sort: 'order',
    limit: 50,
    depth: 0,
  })
  return docs
})

export const ambilLayanan = denganCache(
  'layanan',
  async (slug: string): Promise<Service | null> => {
    const payload = await payloadSitus()
    const { docs } = await payload.find({
      collection: 'services',
      overrideAccess: false,
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
    })
    return docs[0] ?? null
  },
)

export const daftarPortofolio = denganCache(
  'portofolio-daftar',
  async (): Promise<PortfolioItem[]> => {
    const payload = await payloadSitus()
    const { docs } = await payload.find({
      collection: 'portfolio-items',
      overrideAccess: false,
      sort: 'order',
      limit: 100,
      depth: 1,
    })
    return docs
  },
)

export const ambilPortofolio = denganCache(
  'portofolio',
  async (slug: string): Promise<PortfolioItem | null> => {
    const payload = await payloadSitus()
    const { docs } = await payload.find({
      collection: 'portfolio-items',
      overrideAccess: false,
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
    })
    return docs[0] ?? null
  },
)

export const ambilHalaman = denganCache(
  'halaman',
  async (slug: SlugHalaman): Promise<Page | null> => {
    const payload = await payloadSitus()
    const { docs } = await payload.find({
      collection: 'pages',
      overrideAccess: false,
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
    })
    return docs[0] ?? null
  },
)

/** Slug halaman ber-route yang sudah terbit, untuk menu dan footer (tanpa tautan ke 404). */
// Cache menyimpan JSON, jadi yang dicache array; Set dibuat di luar.
const slugHalamanTerbit = denganCache('halaman-terbit', async (): Promise<SlugHalaman[]> => {
  const payload = await payloadSitus()
  const { docs } = await payload.find({
    collection: 'pages',
    overrideAccess: false,
    where: { slug: { in: Object.keys(SLUG_HALAMAN) } },
    limit: 20,
    depth: 0,
    select: { slug: true },
  })
  return docs.map((d) => d.slug as SlugHalaman)
})

export const halamanTerbit = cache(async (): Promise<Set<SlugHalaman>> => {
  try {
    return new Set(await slugHalamanTerbit())
  } catch (err) {
    logger.warn('daftar halaman terbit gagal dimuat', { err })
    return new Set()
  }
})
