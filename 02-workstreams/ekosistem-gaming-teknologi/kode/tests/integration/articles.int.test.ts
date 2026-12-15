import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import type { Article, Category, User } from '@/payload-types'

import { paragrafLexical } from '@/seed/lexical'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let editor: User
let kontributor: User
let kontributorLain: User
let kategori: Category

const isi = (teks: string) => paragrafLexical(teks)

async function buatArtikel(
  data: Partial<RequiredDataFromCollectionSlug<'articles'>>,
  oleh: User = editor,
): Promise<Article> {
  return payload.create({
    collection: 'articles',
    overrideAccess: false,
    user: oleh,
    data: { title: 'Artikel uji', ...data } as RequiredDataFromCollectionSlug<'articles'>,
  })
}

/** Menyiapkan artikel berstatus tertentu lewat jalur sistem; status tidak bisa diatur pengguna. */
async function buatArtikelSistem(
  data: Partial<RequiredDataFromCollectionSlug<'articles'>>,
): Promise<Article> {
  return payload.create({
    collection: 'articles',
    overrideAccess: true,
    data: {
      title: 'Artikel uji',
      author: editor.id,
      ...data,
    } as RequiredDataFromCollectionSlug<'articles'>,
  })
}

beforeAll(async () => {
  payload = await getTestPayload()
  admin = await buatPengguna(payload, 'admin')
  editor = await buatPengguna(payload, 'editor')
  kontributor = await buatPengguna(payload, 'contributor')
  kontributorLain = await buatPengguna(payload, 'contributor')
  kategori = await payload.create({
    collection: 'categories',
    overrideAccess: false,
    user: editor,
    data: { name: 'Gaming News Uji' },
  })
})

describe('kategori & tag', () => {
  it('slug otomatis dan unik', async () => {
    expect(kategori.slug).toBe('gaming-news-uji')
    const kembar = await payload.create({
      collection: 'categories',
      overrideAccess: false,
      user: editor,
      data: { name: 'Gaming News Uji' },
    })
    expect(kembar.slug).toBe('gaming-news-uji-2')
  })

  it('contributor dan visitor hanya bisa membaca', async () => {
    await expect(
      payload.create({
        collection: 'tags',
        overrideAccess: false,
        user: kontributor,
        data: { name: 'Roblox' },
      }),
    ).rejects.toThrow()
    const { docs } = await payload.find({ collection: 'categories', overrideAccess: false })
    expect(docs.length).toBeGreaterThan(0)
  })

  it('kategori yang masih dipakai artikel tidak bisa dihapus', async () => {
    const k = await payload.create({
      collection: 'categories',
      overrideAccess: true,
      data: { name: 'Dipakai' },
    })
    await buatArtikel({ category: k.id })
    await expect(
      payload.delete({ collection: 'categories', id: k.id, overrideAccess: false, user: admin }),
    ).rejects.toThrow(/masih dipakai/)
  })
})

describe('articles: field otomatis', () => {
  it('slug unik, waktu baca terhitung, status default draft', async () => {
    const a = await buatArtikel({ title: 'Rilis Game Baru', body: isi('kata '.repeat(450)) })
    const b = await buatArtikel({ title: 'Rilis Game Baru' })
    expect(a.slug).toBe('rilis-game-baru')
    expect(b.slug).toBe('rilis-game-baru-2')
    expect(a.readingTime).toBe(3)
    expect(b.readingTime).toBe(1)
    expect(a.status).toBe('draft')
    expect(a.publishedAt).toBeFalsy()
  })

  it('slug tetap saat judul diubah', async () => {
    const a = await buatArtikel({ title: 'Judul Awal' })
    const ubah = await payload.update({
      collection: 'articles',
      id: a.id,
      overrideAccess: false,
      user: editor,
      data: { title: 'Judul Baru' },
    })
    expect(ubah.slug).toBe('judul-awal')
  })

  it('publishedAt terisi saat status menjadi published', async () => {
    const a = await buatArtikelSistem({ status: 'published' })
    expect(a.publishedAt).toBeTruthy()
  })

  it('URL sumber harus http(s)', async () => {
    await expect(
      buatArtikel({ sources: [{ label: 'Jahat', url: 'javascript:alert(1)' }] }),
    ).rejects.toThrow()
  })
})

describe('articles: hak akses (TDD §5.2)', () => {
  it('status dan jadwal tidak bisa diatur lewat create/update biasa, termasuk oleh admin', async () => {
    const a = await buatArtikel(
      {
        status: 'published',
        publishAt: new Date().toISOString(),
        publishedAt: new Date().toISOString(),
      },
      admin,
    )
    expect(a.status).toBe('draft')
    expect(a.publishAt).toBeFalsy()
    expect(a.publishedAt).toBeFalsy()
    const ubah = await payload.update({
      collection: 'articles',
      id: a.id,
      overrideAccess: false,
      user: admin,
      data: { status: 'published', title: 'Judul diubah' },
    })
    expect(ubah.title).toBe('Judul diubah')
    expect(ubah.status).toBe('draft')
  })

  it('contributor tidak bisa membaca, mengubah, atau menghapus draft orang lain lewat ID', async () => {
    const punyaLain = await buatArtikel({ title: 'Draft B' }, kontributorLain)
    const opsi = {
      collection: 'articles' as const,
      id: punyaLain.id,
      overrideAccess: false,
      user: kontributor,
    }
    await expect(payload.findByID(opsi)).rejects.toThrow(/not found/i)
    await expect(payload.update({ ...opsi, data: { title: 'Dibajak' } })).rejects.toThrow()
    await expect(payload.delete(opsi)).rejects.toThrow()
    const tetap = await payload.findByID({
      collection: 'articles',
      id: punyaLain.id,
      overrideAccess: true,
    })
    expect(tetap.title).toBe('Draft B')
  })

  it('contributor selalu menjadi penulis dan tidak bisa menerbitkan sendiri', async () => {
    const a = await buatArtikel(
      { author: editor.id, status: 'published', sponsored: true },
      kontributor,
    )
    expect(typeof a.author === 'object' ? a.author?.id : a.author).toBe(kontributor.id)
    expect(a.status).toBe('draft')
    expect(a.sponsored).toBe(false)
  })

  it('visitor hanya melihat artikel publik; draft lewat ID menghasilkan 404', async () => {
    const draft = await buatArtikel({ title: 'Rahasia Draft' })
    const terbit = await buatArtikelSistem({ title: 'Sudah Terbit', status: 'published' })
    const jadwalLewat = await buatArtikelSistem({
      title: 'Jadwal Lewat',
      status: 'scheduled',
      publishAt: new Date(Date.now() - 60_000).toISOString(),
    })
    const jadwalNanti = await buatArtikelSistem({
      title: 'Jadwal Nanti',
      status: 'scheduled',
      publishAt: new Date(Date.now() + 3_600_000).toISOString(),
    })

    const { docs } = await payload.find({
      collection: 'articles',
      overrideAccess: false,
      limit: 200,
    })
    const ids = docs.map((d) => d.id)
    expect(ids).toContain(terbit.id)
    expect(ids).toContain(jadwalLewat.id)
    expect(ids).not.toContain(draft.id)
    expect(ids).not.toContain(jadwalNanti.id)

    await expect(
      payload.findByID({ collection: 'articles', id: draft.id, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('contributor melihat draft miliknya, tetapi tidak draft milik orang lain', async () => {
    const punyaSendiri = await buatArtikel({ title: 'Draft Saya' }, kontributor)
    const punyaLain = await buatArtikel({ title: 'Draft Orang Lain' }, kontributorLain)
    const { docs } = await payload.find({
      collection: 'articles',
      overrideAccess: false,
      user: kontributor,
      limit: 200,
    })
    const ids = docs.map((d) => d.id)
    expect(ids).toContain(punyaSendiri.id)
    expect(ids).not.toContain(punyaLain.id)
  })

  it('contributor tidak bisa mengubah artikel orang lain atau artikel yang sudah terbit', async () => {
    const punyaLain = await buatArtikel({}, kontributorLain)
    await expect(
      payload.update({
        collection: 'articles',
        id: punyaLain.id,
        overrideAccess: false,
        user: kontributor,
        data: { title: 'Dibajak' },
      }),
    ).rejects.toThrow()

    const milikku = await buatArtikel({}, kontributor)
    await payload.update({
      collection: 'articles',
      id: milikku.id,
      overrideAccess: true,
      data: { status: 'published' },
    })
    await expect(
      payload.update({
        collection: 'articles',
        id: milikku.id,
        overrideAccess: false,
        user: kontributor,
        data: { title: 'Ubah setelah terbit' },
      }),
    ).rejects.toThrow()
  })

  it('hapus: hanya draft; editor tidak bisa menghapus', async () => {
    const draft = await buatArtikel({})
    const terbit = await buatArtikelSistem({ status: 'published' })
    await expect(
      payload.delete({ collection: 'articles', id: draft.id, overrideAccess: false, user: editor }),
    ).rejects.toThrow()
    await expect(
      payload.delete({ collection: 'articles', id: terbit.id, overrideAccess: false, user: admin }),
    ).rejects.toThrow()
    await payload.delete({
      collection: 'articles',
      id: draft.id,
      overrideAccess: false,
      user: admin,
    })
    await expect(
      payload.findByID({ collection: 'articles', id: draft.id, overrideAccess: true }),
    ).rejects.toThrow()
  })
})

describe('seed kategori awal', () => {
  it('membuat 10 kategori dokumen induk dan idempoten', async () => {
    const { pastikanKategoriAwal, KATEGORI_AWAL } = await import('@/seed/kategori-awal')
    const pertama = await pastikanKategoriAwal(payload)
    const kedua = await pastikanKategoriAwal(payload)
    expect(pertama).toHaveLength(KATEGORI_AWAL.length)
    expect(kedua.map((k) => k.id)).toEqual(pertama.map((k) => k.id))
    expect(pertama.find((k) => k.name === 'PC & Console')?.slug).toBe('pc-console')
  })
})
