import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { ambilEntriSitemap } from '@/lib/sitemap'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let paths: string[]
let slugPenulis: string | null | undefined

async function artikel(data: Record<string, unknown>) {
  return payload.create({
    collection: 'articles',
    overrideAccess: true,
    data: data as RequiredDataFromCollectionSlug<'articles'>,
  })
}

beforeAll(async () => {
  payload = await getTestPayload()
  const penulis = await buatPengguna(payload, 'contributor')
  slugPenulis = penulis.slugPenulis
  const kategoriIsi = await payload.create({
    collection: 'categories',
    overrideAccess: true,
    data: { name: 'Sitemap Isi' },
  })
  await payload.create({
    collection: 'categories',
    overrideAccess: true,
    data: { name: 'Sitemap Kosong' },
  })
  const tagIsi = await payload.create({
    collection: 'tags',
    overrideAccess: true,
    data: { name: 'Sitemap Tag' },
  })
  await artikel({
    title: 'Sitemap terbit',
    status: 'published',
    category: kategoriIsi.id,
    tags: [tagIsi.id],
    author: penulis.id,
  })
  await artikel({ title: 'Sitemap draft', status: 'draft', category: kategoriIsi.id })
  await artikel({
    title: 'Sitemap terjadwal',
    status: 'scheduled',
    publishAt: new Date(Date.now() + 86_400_000).toISOString(),
    category: kategoriIsi.id,
  })
  await payload.create({
    collection: 'services',
    overrideAccess: true,
    data: { title: 'Sitemap Layanan Terbit', summary: 'Ringkas.', published: true },
  })
  await payload.create({
    collection: 'services',
    overrideAccess: true,
    data: { title: 'Sitemap Layanan Draft', summary: 'Ringkas.', published: false },
  })
  paths = (await ambilEntriSitemap()).map((e) => e.path)
})

describe('sitemap', () => {
  it('memuat halaman statis dan artikel terbit', () => {
    expect(paths).toEqual(expect.arrayContaining(['/', '/berita', '/kontak']))
    expect(paths).toContain('/berita/sitemap-terbit')
  })

  it('tidak memuat draft atau artikel terjadwal yang belum tayang', () => {
    expect(paths).not.toContain('/berita/sitemap-draft')
    expect(paths).not.toContain('/berita/sitemap-terjadwal')
  })

  it('kategori/tag hanya bila punya artikel publik; layanan hanya yang terbit', () => {
    expect(paths).toContain('/kategori/sitemap-isi')
    expect(paths).not.toContain('/kategori/sitemap-kosong')
    expect(paths).toContain('/tag/sitemap-tag')
    expect(slugPenulis).toBeTruthy()
    expect(paths).toContain(`/penulis/${slugPenulis}`)
    expect(paths).toContain('/layanan/sitemap-layanan-terbit')
    expect(paths).not.toContain('/layanan/sitemap-layanan-draft')
  })

  it('tidak ada URL ganda', () => {
    expect(new Set(paths).size).toBe(paths.length)
  })
})
