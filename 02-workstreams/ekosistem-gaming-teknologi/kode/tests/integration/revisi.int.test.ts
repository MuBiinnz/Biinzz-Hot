import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import type { Article, User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let editor: User
let penulis: User
let penulisLain: User
let artikel: Article

const versiArtikel = (oleh: User, id: number) =>
  payload.findVersions({
    collection: 'articles',
    overrideAccess: false,
    user: oleh,
    where: { parent: { equals: id } },
    sort: '-updatedAt',
    limit: 50,
  })

beforeAll(async () => {
  payload = await getTestPayload()
  // Pengguna pertama di DB kosong otomatis super-admin; buat dulu agar peran lain sesuai.
  await buatPengguna(payload, 'super-admin')
  editor = await buatPengguna(payload, 'editor')
  penulis = await buatPengguna(payload, 'contributor')
  penulisLain = await buatPengguna(payload, 'contributor')
  artikel = await payload.create({
    collection: 'articles',
    overrideAccess: false,
    user: penulis,
    data: { title: 'Draf rahasia versi 1' } as never,
  })
  for (const judul of ['Draf rahasia versi 2', 'Draf rahasia versi 3']) {
    await payload.update({
      collection: 'articles',
      id: artikel.id,
      overrideAccess: false,
      user: penulis,
      data: { title: judul },
    })
  }
})

describe('riwayat revisi artikel (EDT-08)', () => {
  it('editor melihat semua versi beserta isinya', async () => {
    const { docs } = await versiArtikel(editor, artikel.id)
    expect(docs.map((v) => v.version.title)).toEqual([
      'Draf rahasia versi 3',
      'Draf rahasia versi 2',
      'Draf rahasia versi 1',
    ])
  })

  it('penulis melihat riwayat artikelnya sendiri', async () => {
    const { docs } = await versiArtikel(penulis, artikel.id)
    expect(docs).toHaveLength(3)
  })

  it('contributor lain tidak bisa membaca versi draf orang lain (IDOR)', async () => {
    const { docs } = await versiArtikel(penulisLain, artikel.id)
    expect(docs).toHaveLength(0)
    const semua = await payload.findVersions({
      collection: 'articles',
      overrideAccess: false,
      user: penulisLain,
      limit: 200,
    })
    expect(semua.docs.some((v) => String(v.parent) === String(artikel.id))).toBe(false)
    const { docs: versiEditor } = await versiArtikel(editor, artikel.id)
    await expect(
      payload.findVersionByID({
        collection: 'articles',
        id: versiEditor[0].id,
        overrideAccess: false,
        user: penulisLain,
      }),
    ).rejects.toThrow()
  })

  it('visitor tidak bisa membaca versi', async () => {
    await expect(
      payload.findVersions({ collection: 'articles', overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('versi tidak bisa dipulihkan oleh contributor', async () => {
    const { docs } = await versiArtikel(editor, artikel.id)
    await expect(
      payload.restoreVersion({
        collection: 'articles',
        id: docs[2].id,
        overrideAccess: false,
        user: penulisLain,
      }),
    ).rejects.toThrow()
  })
})

describe('pulihkan versi tidak melompati workflow', () => {
  it('memulihkan versi lama mengembalikan isi, tetapi status/jadwal tetap', async () => {
    const { createLocalReq } = await import('payload')
    const { jalankanTransisi } = await import('@/lib/editorial/transisi-server')
    const sharp = (await import('sharp')).default
    const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#111' } })
      .png()
      .toBuffer()
    const gambar = await payload.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: 'Uji revisi' },
      file: { data: png, mimetype: 'image/png', name: 'r.png', size: png.length },
    })
    const kategori = await payload.create({
      collection: 'categories',
      overrideAccess: true,
      data: { name: 'Revisi' },
    })
    const { paragrafLexical } = await import('@/seed/lexical')
    const a = await payload.create({
      collection: 'articles',
      overrideAccess: false,
      user: penulis,
      data: {
        title: 'Revisi pulihkan awal',
        excerpt: 'Ringkasan.',
        body: paragrafLexical('Isi.'),
        category: kategori.id,
        featuredImage: gambar.id,
      } as never,
    })
    await payload.update({
      collection: 'articles',
      id: a.id,
      overrideAccess: false,
      user: penulis,
      data: { title: 'Revisi pulihkan kedua' },
    })
    const req = await createLocalReq({ user: penulis }, payload)
    expect((await jalankanTransisi({ req, idArtikel: a.id, ke: 'submitted' })).ok).toBe(true)

    const { docs } = await versiArtikel(editor, a.id)
    const versiAwal = docs.find((v) => v.version.title === 'Revisi pulihkan awal')
    expect(versiAwal?.version.status).toBe('draft')

    await payload.restoreVersion({
      collection: 'articles',
      id: versiAwal!.id,
      overrideAccess: false,
      user: editor,
    })
    const setelah = await payload.findByID({
      collection: 'articles',
      id: a.id,
      overrideAccess: true,
    })
    expect(setelah.title).toBe('Revisi pulihkan awal')
    expect(setelah.status).toBe('submitted')
  })
})
