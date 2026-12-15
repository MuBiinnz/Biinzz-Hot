import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  ambilArtikel,
  ambilArtikelTerkait,
  ambilPenulisDariSlug,
  ambilPenulisPublik,
} from '@/lib/berita/query'
import type { Article, Category, User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let penulis: User
let tanpaArtikel: User
let kategori: Category
let utama: Article

async function artikel(data: Partial<RequiredDataFromCollectionSlug<'articles'>>) {
  return payload.create({
    collection: 'articles',
    overrideAccess: true,
    data: { title: 'Detail uji', ...data } as RequiredDataFromCollectionSlug<'articles'>,
  })
}

beforeAll(async () => {
  payload = await getTestPayload()
  penulis = await buatPengguna(payload, 'contributor', { name: 'Penulis Detail', bio: 'Bio uji' })
  tanpaArtikel = await buatPengguna(payload, 'editor', { name: 'Editor Tanpa Artikel' })
  kategori = await payload.create({
    collection: 'categories',
    overrideAccess: true,
    data: { name: 'Kategori Detail' },
  })
  utama = await artikel({
    title: 'Artikel Detail Utama',
    status: 'published',
    author: penulis.id,
    category: kategori.id,
  })
  await artikel({ title: 'Terkait Satu', status: 'published', category: kategori.id })
  await artikel({ title: 'Terkait Draft', category: kategori.id })
})

describe('ambilArtikel', () => {
  it('artikel publik ditemukan lewat slug', async () => {
    expect((await ambilArtikel('artikel-detail-utama'))?.id).toBe(utama.id)
  })

  it('draft dan slug salah menghasilkan null', async () => {
    expect(await ambilArtikel('terkait-draft')).toBeNull()
    expect(await ambilArtikel('tidak-ada')).toBeNull()
  })
})

describe('ambilArtikelTerkait', () => {
  it('hanya artikel publik lain di kategori yang sama', async () => {
    const terkait = await ambilArtikelTerkait(utama)
    expect(terkait.map((a) => a.title)).toEqual(['Terkait Satu'])
  })
})

describe('penulis publik', () => {
  it('tidak membocorkan email, peran, atau status', async () => {
    const p = await ambilPenulisPublik(penulis.id)
    expect(p?.name).toBe('Penulis Detail')
    expect(p?.bio).toBe('Bio uji')
    expect(p).not.toHaveProperty('email')
    expect(p).not.toHaveProperty('role')
    expect(p).not.toHaveProperty('status')
  })

  it('profil penulis hanya ada bila punya artikel publik', async () => {
    expect((await ambilPenulisDariSlug(penulis.slugPenulis!))?.id).toBe(penulis.id)
    expect(await ambilPenulisDariSlug(tanpaArtikel.slugPenulis!)).toBeNull()
    expect(await ambilPenulisDariSlug('tidak-ada')).toBeNull()
  })
})
