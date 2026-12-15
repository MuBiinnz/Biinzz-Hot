import { createLocalReq, type Payload, type RequiredDataFromCollectionSlug } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

import type { StatusArtikel } from '@/domain/editorial/artikel'
import { ambilDasbor } from '@/lib/editorial/dasbor'
import { jalankanTransisi } from '@/lib/editorial/transisi-server'
import type { Article, User } from '@/payload-types'
import { paragrafLexical } from '@/seed/lexical'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let editor: User
let penulis: User
let penulisLain: User
let idKategori: number
let idGambar: number

async function transisi(oleh: User, a: Pick<Article, 'id'>, ke: StatusArtikel, notes?: string) {
  const req = await createLocalReq({ user: oleh }, payload)
  const r = await jalankanTransisi({ req, idArtikel: a.id, ke, notes })
  expect(r.ok, `${ke}: ${r.ok ? '' : r.reason}`).toBe(true)
}

async function draft(oleh: User, title: string): Promise<Article> {
  const data: Partial<RequiredDataFromCollectionSlug<'articles'>> = {
    title,
    excerpt: 'Ringkasan.',
    body: paragrafLexical('Isi.'),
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

const notifUntuk = async (u: User) =>
  (
    await payload.find({
      collection: 'notifications',
      overrideAccess: false,
      user: u,
      depth: 0,
      limit: 100,
      sort: '-createdAt',
    })
  ).docs

beforeAll(async () => {
  payload = await getTestPayload()
  // Pengguna pertama di DB kosong otomatis super-admin; buat dulu agar peran lain sesuai.
  await buatPengguna(payload, 'super-admin')
  admin = await buatPengguna(payload, 'admin')
  editor = await buatPengguna(payload, 'editor')
  penulis = await buatPengguna(payload, 'contributor')
  penulisLain = await buatPengguna(payload, 'contributor')
  idKategori = (
    await payload.create({
      collection: 'categories',
      overrideAccess: true,
      data: { name: 'Notif' },
    })
  ).id
  const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#000' } })
    .png()
    .toBuffer()
  idGambar = (
    await payload.create({
      collection: 'media',
      overrideAccess: true,
      data: { alt: 'Uji notifikasi' },
      file: { data: png, mimetype: 'image/png', name: 'n.png', size: png.length },
    })
  ).id
})

describe('notifikasi transisi', () => {
  it('submit → semua editor+ (bukan aktor); keputusan editor → penulis dengan catatan', async () => {
    const a = await draft(penulis, 'Notif Satu')
    await transisi(penulis, a, 'submitted')

    const untukEditor = await notifUntuk(editor)
    expect(untukEditor[0]).toMatchObject({
      type: 'artikel.dikirim',
      message: 'Artikel "Notif Satu" menunggu review.',
      link: `/admin/collections/articles/${a.id}`,
    })
    expect((await notifUntuk(admin))[0]?.type).toBe('artikel.dikirim')
    expect(await notifUntuk(penulis)).toHaveLength(0)

    await transisi(editor, a, 'in_review')
    await transisi(editor, a, 'revision_requested', 'Perbaiki judul.')
    const untukPenulis = await notifUntuk(penulis)
    expect(untukPenulis.map((n) => n.type)).toEqual(['artikel.revisi', 'artikel.direview'])
    expect(untukPenulis[0].message).toContain('Catatan: Perbaiki judul.')
    // Editor yang bertindak tidak dikirimi notifikasi atas tindakannya sendiri.
    expect((await notifUntuk(editor)).filter((n) => n.type === 'artikel.revisi')).toHaveLength(0)
  })
})

describe('akses notifikasi', () => {
  it('hanya penerima yang membaca; penerima hanya bisa mengisi readAt', async () => {
    const [n] = await notifUntuk(penulis)
    expect(n).toBeTruthy()
    expect(await notifUntuk(penulisLain)).toHaveLength(0)
    await expect(
      payload.update({
        collection: 'notifications',
        id: n.id,
        overrideAccess: false,
        user: penulisLain,
        data: { readAt: new Date().toISOString() },
      }),
    ).rejects.toThrow()

    const dibaca = await payload.update({
      collection: 'notifications',
      id: n.id,
      overrideAccess: false,
      user: penulis,
      data: { readAt: new Date().toISOString(), message: 'Pesan palsu' },
    })
    expect(dibaca.readAt).toBeTruthy()
    expect(dibaca.message).not.toBe('Pesan palsu')

    await expect(
      payload.create({
        collection: 'notifications',
        overrideAccess: false,
        user: admin,
        data: { recipient: penulis.id, type: 'artikel.terbit', message: 'Palsu' },
      }),
    ).rejects.toThrow()
  })
})

describe('ambilDasbor', () => {
  it('contributor: hanya artikel dan notifikasi miliknya, catatan editor terakhir, tanpa antrean', async () => {
    await draft(penulisLain, 'Milik Orang Lain')
    const d = await ambilDasbor(payload, penulis)
    expect(d.antreanReview).toBeNull()
    expect(d.artikelSaya.map((a) => a.title)).toEqual(['Notif Satu'])
    expect(d.jumlahSaya.revision_requested).toBe(1)
    expect(d.jumlahSaya.draft).toBe(0)
    expect(d.catatanTerakhir).toMatchObject({
      judulArtikel: 'Notif Satu',
      toStatus: 'revision_requested',
      notes: 'Perbaiki judul.',
    })
    expect(d.notifikasi.length).toBe(2)
    expect(d.belumDibaca).toBe(1) // satu sudah ditandai dibaca di test akses
  })

  it('editor: antrean review terisi; dasbor kosong tetap aman', async () => {
    const b = await draft(penulisLain, 'Menunggu Review')
    await transisi(penulisLain, b, 'submitted')
    const d = await ambilDasbor(payload, editor)
    expect(d.antreanReview?.submitted).toBeGreaterThanOrEqual(1)
    expect(d.artikelSaya).toEqual([])

    const baru = await buatPengguna(payload, 'contributor')
    const kosong = await ambilDasbor(payload, baru)
    expect(kosong).toMatchObject({
      artikelSaya: [],
      notifikasi: [],
      belumDibaca: 0,
      catatanTerakhir: null,
    })
  })
})

describe('hapus akun penerima notifikasi', () => {
  it('akun yang punya notifikasi tetap bisa dihapus; notifikasinya ikut terhapus', async () => {
    const editorSementara = await buatPengguna(payload, 'editor')
    const c = await draft(penulisLain, 'Pemicu notifikasi editor')
    await transisi(penulisLain, c, 'submitted')
    expect((await notifUntuk(editorSementara)).length).toBeGreaterThan(0)

    await payload.delete({
      collection: 'users',
      id: editorSementara.id,
      overrideAccess: true,
    })
    const sisa = await payload.count({
      collection: 'notifications',
      overrideAccess: true,
      where: { recipient: { equals: editorSementara.id } },
    })
    expect(sisa.totalDocs).toBe(0)
  })
})
