import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import { logger } from '@/lib/logger'
import type { Page, PortfolioItem, Service } from '@/payload-types'

import { SLUG_HALAMAN, type SlugHalaman } from './halaman'

const payloadSitus = () => getPayload({ config })

/** Semua query di sini berjalan sebagai visitor: access koleksi hanya meloloskan yang published. */
export async function daftarLayanan(): Promise<Service[]> {
  const payload = await payloadSitus()
  const { docs } = await payload.find({
    collection: 'services',
    overrideAccess: false,
    sort: 'order',
    limit: 50,
    depth: 0,
  })
  return docs
}

export async function ambilLayanan(slug: string): Promise<Service | null> {
  const payload = await payloadSitus()
  const { docs } = await payload.find({
    collection: 'services',
    overrideAccess: false,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  })
  return docs[0] ?? null
}

export async function daftarPortofolio(): Promise<PortfolioItem[]> {
  const payload = await payloadSitus()
  const { docs } = await payload.find({
    collection: 'portfolio-items',
    overrideAccess: false,
    sort: 'order',
    limit: 100,
    depth: 1,
  })
  return docs
}

export async function ambilPortofolio(slug: string): Promise<PortfolioItem | null> {
  const payload = await payloadSitus()
  const { docs } = await payload.find({
    collection: 'portfolio-items',
    overrideAccess: false,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  })
  return docs[0] ?? null
}

export async function ambilHalaman(slug: SlugHalaman): Promise<Page | null> {
  const payload = await payloadSitus()
  const { docs } = await payload.find({
    collection: 'pages',
    overrideAccess: false,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  })
  return docs[0] ?? null
}

/** Slug halaman ber-route yang sudah terbit, untuk menu dan footer (tanpa tautan ke 404). */
export const halamanTerbit = cache(async (): Promise<Set<SlugHalaman>> => {
  try {
    const payload = await payloadSitus()
    const { docs } = await payload.find({
      collection: 'pages',
      overrideAccess: false,
      where: { slug: { in: Object.keys(SLUG_HALAMAN) } },
      limit: 20,
      depth: 0,
      select: { slug: true },
    })
    return new Set(docs.map((d) => d.slug as SlugHalaman))
  } catch (err) {
    logger.warn('daftar halaman terbit gagal dimuat', { err })
    return new Set()
  }
})
