import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { ambilDaftarArtikel, ambilKategori, ambilTag } from '@/lib/berita/query'
import type { Category, Tag } from '@/payload-types'

import { getTestPayload } from './helpers'

let payload: Payload
let kategori: Category
let kategoriLain: Category
let tag: Tag

const jam = (n: number) => new Date(Date.UTC(2026, 0, 1, n)).toISOString()

async function artikel(data: Record<string, unknown>) {
  return payload.create({
    collection: 'articles',
    overrideAccess: true,
    data: { title: 'Daftar uji', ...data } as RequiredDataFromCollectionSlug<'articles'>,
  })
}

beforeAll(async () => {
  payload = await getTestPayload()
  kategori = await payload.create({
    collection: 'categories',
    overrideAccess: true,
    data: { name: 'Kategori Daftar' },
  })
  kategoriLain = await payload.create({
    collection: 'categories',
    overrideAccess: true,
    data: { name: 'Kategori Lain Daftar' },
  })
  tag = await payload.create({
    collection: 'tags',
    overrideAccess: true,
    data: { name: 'Tag Daftar' },
  })

  // 13 artikel terbit di kategori uji -> 2 halaman.
  for (let i = 1; i <= 13; i++) {
    await artikel({
      title: `Terbit ${i}`,
      status: 'published',
      publishedAt: jam(i),
      category: kategori.id,
      tags: i === 1 ? [tag.id] : [],
    })
  }
  await artikel({ title: 'Draft tersembunyi', category: kategori.id, tags: [tag.id] })
  await artikel({
    title: 'Jadwal nanti',
    status: 'scheduled',
    publishAt: new Date(Date.now() + 3_600_000).toISOString(),
    category: kategori.id,
  })
  await artikel({ title: 'Di kategori lain', status: 'published', category: kategoriLain.id })
})

describe('ambilDaftarArtikel', () => {
  it('hanya artikel publik, 12 per halaman, terbaru dulu', async () => {
    const h1 = await ambilDaftarArtikel({
      halaman: 1,
      where: { category: { equals: kategori.id } },
    })
    expect(h1.totalArtikel).toBe(13)
    expect(h1.totalHalaman).toBe(2)
    expect(h1.artikel).toHaveLength(12)
    expect(h1.artikel[0].title).toBe('Terbit 13')
    const judul = h1.artikel.map((a) => a.title)
    expect(judul).not.toContain('Draft tersembunyi')
    expect(judul).not.toContain('Jadwal nanti')

    const h2 = await ambilDaftarArtikel({
      halaman: 2,
      where: { category: { equals: kategori.id } },
    })
    expect(h2.artikel.map((a) => a.title)).toEqual(['Terbit 1'])
  })

  it('filter tag hanya menampilkan artikel publik bertag itu', async () => {
    const h = await ambilDaftarArtikel({ halaman: 1, where: { tags: { contains: tag.id } } })
    expect(h.artikel.map((a) => a.title)).toEqual(['Terbit 1'])
  })

  it('kartu tidak membawa isi artikel penuh', async () => {
    const h = await ambilDaftarArtikel({ halaman: 1 })
    expect(h.artikel[0]).not.toHaveProperty('body')
  })
})

describe('ambilKategori / ambilTag', () => {
  it('menemukan lewat slug, null bila tidak ada', async () => {
    expect((await ambilKategori('kategori-daftar'))?.id).toBe(kategori.id)
    expect((await ambilTag('tag-daftar'))?.id).toBe(tag.id)
    expect(await ambilKategori('tidak-ada')).toBeNull()
  })
})

describe('artikel terjadwal', () => {
  it('publishedAt mengikuti jadwal agar urutan daftar benar', async () => {
    const publishAt = new Date(Date.now() - 60_000).toISOString()
    const a = await artikel({ title: 'Terjadwal lewat', status: 'scheduled', publishAt })
    expect(a.publishedAt).toBe(publishAt)
  })
})
