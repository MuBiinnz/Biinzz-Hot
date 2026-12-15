import { createLocalReq, type Payload, type RequiredDataFromCollectionSlug } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

import type { StatusArtikel } from '@/domain/editorial/artikel'
import { jalankanTransisi } from '@/lib/editorial/transisi-server'
import type { Article, User } from '@/payload-types'
import { paragrafLexical } from '@/seed/lexical'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let editor: User
let editorLain: User
let penulis: User
let penulisLain: User
let idKategori: number
let idGambar: number

async function transisi(
  oleh: User | 'sistem',
  artikel: Pick<Article, 'id'>,
  ke: StatusArtikel,
  opsi: { notes?: string; publishAt?: string; now?: Date } = {},
) {
  const sistem = oleh === 'sistem'
  const req = await createLocalReq({ user: sistem ? undefined : oleh }, payload)
  return jalankanTransisi({ req, idArtikel: artikel.id, ke, sistem, ...opsi })
}

async function draftLengkap(oleh: User, judul = 'Artikel transisi uji'): Promise<Article> {
  const data: Partial<RequiredDataFromCollectionSlug<'articles'>> = {
    title: judul,
    excerpt: 'Ringkasan artikel uji.',
    body: paragrafLexical('Isi artikel uji transisi.'),
    category: idKategori,
    featuredImage: idGambar,
  }
  return payload.create({
    collection: 'articles',
    overrideAccess: false,
    user: oleh,
    data: data as RequiredDataFromCollectionSlug<'articles'>,
  })
}

const riwayat = async (id: number) =>
  (
    await payload.find({
      collection: 'editorial-reviews',
      overrideAccess: true,
      where: { article: { equals: id } },
      sort: 'createdAt',
      depth: 0,
      limit: 50,
    })
  ).docs

const baca = (id: number) =>
  payload.findByID({ collection: 'articles', id, overrideAccess: true, depth: 0 })

beforeAll(async () => {
  payload = await getTestPayload()
  admin = await buatPengguna(payload, 'admin')
  editor = await buatPengguna(payload, 'editor')
  editorLain = await buatPengguna(payload, 'editor')
  penulis = await buatPengguna(payload, 'contributor')
  penulisLain = await buatPengguna(payload, 'contributor')
  idKategori = (
    await payload.create({
      collection: 'categories',
      overrideAccess: true,
      data: { name: 'Kategori transisi' },
    })
  ).id
  const png = await sharp({
    create: { width: 40, height: 30, channels: 3, background: '#224488' },
  })
    .png()
    .toBuffer()
  idGambar = (
    await payload.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: 'Gambar uji transisi' },
      file: { data: png, mimetype: 'image/png', name: 'uji.png', size: png.length },
    })
  ).id
})

describe('alur editorial lengkap', () => {
  it('contributor submit → editor review → revisi → submit ulang → setujui → terbit', async () => {
    const a = await draftLengkap(penulis)
    expect((await transisi(penulis, a, 'submitted')).ok).toBe(true)
    expect((await transisi(editor, a, 'in_review')).ok).toBe(true)
    expect(
      (await transisi(editor, a, 'revision_requested', { notes: 'Tambahkan sumber resmi.' })).ok,
    ).toBe(true)

    // Saat revisi diminta, penulis boleh mengubah isi lagi.
    await payload.update({
      collection: 'articles',
      id: a.id,
      overrideAccess: false,
      user: penulis,
      data: { excerpt: 'Ringkasan sudah diperbaiki.' },
    })
    expect((await transisi(penulis, a, 'submitted')).ok).toBe(true)
    expect((await transisi(editor, a, 'in_review')).ok).toBe(true)
    expect((await transisi(editor, a, 'approved')).ok).toBe(true)
    const terbit = await transisi(editor, a, 'published')
    expect(terbit).toMatchObject({ ok: true, artikel: { status: 'published' } })

    const akhir = await baca(a.id)
    expect(akhir.status).toBe('published')
    expect(akhir.publishedAt).toBeTruthy()

    const entri = await riwayat(a.id)
    expect(entri.map((e) => `${e.fromStatus}>${e.toStatus}`)).toEqual([
      'draft>submitted',
      'submitted>in_review',
      'in_review>revision_requested',
      'revision_requested>submitted',
      'submitted>in_review',
      'in_review>approved',
      'approved>published',
    ])
    expect(entri[2].notes).toBe('Tambahkan sumber resmi.')
    expect(entri[0].actor).toBe(penulis.id)
    expect(entri[1].actor).toBe(editor.id)

    const audit = await payload.find({
      collection: 'audit-logs',
      overrideAccess: true,
      where: {
        and: [{ entityType: { equals: 'articles' } }, { entityId: { equals: String(a.id) } }],
      },
      limit: 50,
    })
    expect(audit.totalDocs).toBe(7)
    expect(audit.docs.every((d) => d.action === 'artikel.transisi')).toBe(true)

    // Setelah terbit, penulis tidak bisa lagi mengubah isi.
    await expect(
      payload.update({
        collection: 'articles',
        id: a.id,
        overrideAccess: false,
        user: penulis,
        data: { title: 'Ubah diam-diam' },
      }),
    ).rejects.toThrow()
  })
})

describe('penolakan di server', () => {
  it('draft orang lain = tidak ditemukan (tanpa membocorkan bahwa artikel ada)', async () => {
    const a = await draftLengkap(penulisLain)
    const r = await transisi(penulis, a, 'submitted')
    expect(r).toMatchObject({ ok: false, kode: 'tidak_ditemukan' })
    expect((await baca(a.id)).status).toBe('draft')
  })

  it('contributor tidak bisa mereview artikelnya sendiri', async () => {
    const a = await draftLengkap(penulis)
    await transisi(penulis, a, 'submitted')
    expect(await transisi(penulis, a, 'in_review')).toMatchObject({ ok: false, kode: 'wewenang' })
  })

  it('editor tidak bisa menerbitkan ulang arsip; admin bisa', async () => {
    const a = await draftLengkap(editor, 'Untuk diarsipkan')
    for (const ke of ['submitted', 'in_review', 'approved', 'published', 'archived'] as const) {
      expect((await transisi(editor, a, ke)).ok, ke).toBe(true)
    }
    expect(await transisi(editor, a, 'published')).toMatchObject({ ok: false, kode: 'wewenang' })
    expect((await transisi(admin, a, 'published')).ok).toBe(true)
  })

  it('syarat tidak terpenuhi: tidak ada yang tersimpan', async () => {
    const tidakLengkap = await payload.create({
      collection: 'articles',
      overrideAccess: false,
      user: penulis,
      data: { title: 'Belum lengkap' } as RequiredDataFromCollectionSlug<'articles'>,
    })
    expect(await transisi(penulis, tidakLengkap, 'submitted')).toMatchObject({
      ok: false,
      kode: 'syarat',
      reason: expect.stringContaining('ringkasan'),
    })

    const a = await draftLengkap(penulis)
    await transisi(penulis, a, 'submitted')
    await transisi(editor, a, 'in_review')
    expect(await transisi(editor, a, 'rejected', { notes: '  ' })).toMatchObject({
      ok: false,
      kode: 'syarat',
    })
    expect((await baca(a.id)).status).toBe('in_review')
    expect(await riwayat(tidakLengkap.id)).toHaveLength(0)
    expect(await riwayat(a.id)).toHaveLength(2)
  })

  it('transisi yang tidak ada di tabel ditolak sebagai tidak sah', async () => {
    const a = await draftLengkap(editor)
    expect(await transisi(admin, a, 'published')).toMatchObject({ ok: false, kode: 'tidak_sah' })
  })

  it('ID tidak valid = tidak ditemukan', async () => {
    expect(await transisi(editor, { id: 99_999_999 }, 'submitted')).toMatchObject({
      ok: false,
      kode: 'tidak_ditemukan',
    })
  })
})

describe('penjadwalan lewat transisi', () => {
  it('approved → scheduled, sistem baru bisa menerbitkan setelah waktunya', async () => {
    const a = await draftLengkap(editor, 'Terjadwal')
    for (const ke of ['submitted', 'in_review', 'approved'] as const) await transisi(editor, a, ke)
    const jadwal = new Date(Date.now() + 3_600_000).toISOString()
    expect(await transisi(editor, a, 'scheduled', { publishAt: jadwal })).toMatchObject({
      ok: true,
      artikel: { status: 'scheduled', publishAt: jadwal, publishedAt: jadwal },
    })

    expect(await transisi('sistem', a, 'published')).toMatchObject({ ok: false, kode: 'syarat' })
    const nanti = new Date(Date.now() + 2 * 3_600_000)
    expect(await transisi('sistem', a, 'published', { now: nanti })).toMatchObject({
      ok: true,
      artikel: { status: 'published', publishedAt: jadwal },
    })
    const entri = await riwayat(a.id)
    expect(entri.at(-1)?.actor ?? null).toBeNull()
  })
})

describe('transisi bersamaan', () => {
  it('dua editor memutuskan artikel yang sama sekaligus: hanya satu yang berhasil', async () => {
    const a = await draftLengkap(penulis)
    await transisi(penulis, a, 'submitted')
    await transisi(editor, a, 'in_review')
    const hasil = await Promise.all([
      transisi(editor, a, 'approved'),
      transisi(editorLain, a, 'rejected', { notes: 'Tidak sesuai pedoman.' }),
    ])
    expect(hasil.filter((h) => h.ok)).toHaveLength(1)
    expect(hasil.find((h) => !h.ok)).toMatchObject({ kode: 'tidak_sah' })
    expect(await riwayat(a.id)).toHaveLength(3)
  })
})

describe('editorial-reviews & audit-logs append-only', () => {
  it('tidak bisa dibuat, diubah, atau dihapus lewat API biasa, bahkan oleh admin', async () => {
    const a = await draftLengkap(penulis)
    await transisi(penulis, a, 'submitted')
    const [entri] = await riwayat(a.id)
    await expect(
      payload.create({
        collection: 'editorial-reviews',
        overrideAccess: false,
        user: admin,
        data: { article: a.id, fromStatus: 'draft', toStatus: 'published' },
      }),
    ).rejects.toThrow()
    await expect(
      payload.update({
        collection: 'editorial-reviews',
        id: entri.id,
        overrideAccess: false,
        user: admin,
        data: { notes: 'diubah' },
      }),
    ).rejects.toThrow()
    await expect(
      payload.delete({
        collection: 'editorial-reviews',
        id: entri.id,
        overrideAccess: false,
        user: admin,
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'audit-logs',
        overrideAccess: false,
        user: admin,
        data: { action: 'palsu', entityType: 'x', entityId: '1' },
      }),
    ).rejects.toThrow()
  })

  it('contributor hanya membaca riwayat artikelnya; audit hanya untuk admin+', async () => {
    const milikku = await draftLengkap(penulis, 'Riwayat milikku')
    const milikLain = await draftLengkap(penulisLain, 'Riwayat orang lain')
    await transisi(penulis, milikku, 'submitted')
    await transisi(penulisLain, milikLain, 'submitted')

    const { docs } = await payload.find({
      collection: 'editorial-reviews',
      overrideAccess: false,
      user: penulis,
      depth: 0,
      limit: 200,
    })
    const artikelTerlihat = new Set(docs.map((d) => d.article))
    expect(artikelTerlihat.has(milikku.id)).toBe(true)
    expect(artikelTerlihat.has(milikLain.id)).toBe(false)

    await expect(
      payload.find({ collection: 'audit-logs', overrideAccess: false, user: editor }),
    ).rejects.toThrow()
    const audit = await payload.find({
      collection: 'audit-logs',
      overrideAccess: false,
      user: admin,
    })
    expect(audit.totalDocs).toBeGreaterThan(0)
  })
})
