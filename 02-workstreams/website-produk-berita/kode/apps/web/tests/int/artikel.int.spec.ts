// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { Forbidden } from 'payload'
import type { Media, User } from '@/payload-types'
import { awalHariWIB } from '@/collections/Artikel/hooks'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

const PNG_KECIL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
)

const hariLalu = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString()

async function buatSampul(payload: Payload): Promise<Media> {
  const admin = await buatUser(payload, { role: 'admin' })
  return payload.create({
    collection: 'media',
    data: { alt: 'sampul' },
    file: { data: PNG_KECIL, mimetype: 'image/png', name: 'sampul.png', size: PNG_KECIL.length },
    user: admin,
    overrideAccess: false,
  })
}

describe('awalHariWIB', () => {
  it('siang hari WIB -> tengah malam WIB hari itu', () => {
    expect(awalHariWIB(new Date('2026-12-07T05:00:00Z')).toISOString()).toBe('2026-12-06T17:00:00.000Z')
  })
  it('tepat setelah 17:00 UTC sudah hari WIB berikutnya', () => {
    expect(awalHariWIB(new Date('2026-12-07T17:00:01Z')).toISOString()).toBe('2026-12-07T17:00:00.000Z')
    expect(awalHariWIB(new Date('2026-12-07T16:59:59Z')).toISOString()).toBe('2026-12-06T17:00:00.000Z')
  })
})

describe('koleksi artikel', () => {
  let payload: Payload
  let sampul: Media

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
    sampul = await buatSampul(payload)
  })

  const tulis = (user: User | undefined, data: Record<string, unknown> = {}) =>
    payload.create({
      collection: 'artikel',
      data: { judul: `Judul ${Math.random()}`, sampul: sampul.id, status: 'terbit', ...data } as never,
      user,
      overrideAccess: false,
    })

  it('penulis disetujui langsung terbit', async () => {
    const penulis = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(penulis)
    expect(a.status).toBe('terbit')
    expect(a.tanggalTerbit).toBeTruthy()
    expect(typeof a.penulis === 'object' ? a.penulis.id : a.penulis).toBe(penulis.id)
  })

  it('penulis tidak bisa menetapkan penulis lain atau tanggal terbit sendiri', async () => {
    const a1 = await buatUser(payload, { role: 'penulis' })
    const a2 = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(a1, { penulis: a2.id, tanggalTerbit: '2020-01-01T00:00:00.000Z' })
    expect(typeof a.penulis === 'object' ? a.penulis.id : a.penulis).toBe(a1.id)
    expect(new Date(a.tanggalTerbit!).getFullYear()).toBeGreaterThan(2020)
  })

  it.each(['menunggu', 'ditolak', 'dibekukan'] as const)('penulis %s ditolak', async (status) => {
    const penulis = await buatUser(payload, { role: 'penulis', status })
    await expect(tulis(penulis)).rejects.toThrow(Forbidden)
  })

  it('bersponsor masuk antrean', async () => {
    const penulis = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(penulis, { jenis: 'bersponsor' })
    expect(a.status).toBe('menunggu-persetujuan')
    expect(a.tanggalTerbit).toBeFalsy()
  })

  it('bersponsor yang diedit lagi kembali ke antrean; admin yang menyetujui', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const penulis = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(penulis, { jenis: 'bersponsor' })
    const disetujui = await payload.update({ collection: 'artikel', id: a.id, data: { status: 'terbit' }, user: admin, overrideAccess: false })
    expect(disetujui.status).toBe('terbit')
    expect(disetujui.tanggalTerbit).toBeTruthy()
    const diedit = await payload.update({ collection: 'artikel', id: a.id, data: { judul: 'Baru', status: 'terbit' }, user: penulis, overrideAccess: false })
    expect(diedit.status).toBe('menunggu-persetujuan')
    expect(diedit.tanggalTerbit).toBe(disetujui.tanggalTerbit)
  })

  it('penulis tidak bisa melepas label bersponsor (terbit yang disetujui)', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const penulis = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(penulis, { jenis: 'bersponsor' })
    await payload.update({ collection: 'artikel', id: a.id, data: { status: 'terbit' }, user: admin, overrideAccess: false })
    const b = await payload.update({ collection: 'artikel', id: a.id, data: { jenis: 'biasa', judul: 'Edit' }, user: penulis, overrideAccess: false })
    expect(b.jenis).toBe('bersponsor')
    expect(b.status).toBe('menunggu-persetujuan')
  })

  it('penulis tidak bisa melepas label bersponsor lewat draf lalu terbit', async () => {
    const penulis = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(penulis, { jenis: 'bersponsor' })
    await payload.update({ collection: 'artikel', id: a.id, data: { status: 'draf' }, user: penulis, overrideAccess: false })
    const b = await payload.update({ collection: 'artikel', id: a.id, data: { jenis: 'biasa', status: 'terbit' }, user: penulis, overrideAccess: false })
    expect(b.jenis).toBe('bersponsor')
    expect(b.status).toBe('menunggu-persetujuan')
  })

  it.each(['promo-jasa-web', 'kurasi'] as const)('%s hanya admin', async (jenis) => {
    const penulis = await buatUser(payload, { role: 'penulis' })
    await expect(tulis(penulis, { jenis })).rejects.toThrow('Jenis ini hanya untuk admin')
    const admin = await buatUser(payload, { role: 'admin' })
    expect((await tulis(admin, { jenis })).jenis).toBe(jenis)
  })

  it('penulis tidak bisa menaikkan artikel yang diturunkan, maupun menurunkan sendiri', async () => {
    const penulis = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(penulis)
    await expect(
      payload.update({ collection: 'artikel', id: a.id, data: { status: 'diturunkan' }, user: penulis, overrideAccess: false }),
    ).rejects.toThrow()
    await payload.update({ collection: 'artikel', id: a.id, data: { status: 'diturunkan' }, overrideAccess: true })
    await expect(
      payload.update({ collection: 'artikel', id: a.id, data: { status: 'terbit' }, user: penulis, overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.update({ collection: 'artikel', id: a.id, data: { status: 'draf' }, user: penulis, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('penulis boleh menarik artikelnya dari terbit ke draf', async () => {
    const penulis = await buatUser(payload, { role: 'penulis' })
    const a = await tulis(penulis)
    const b = await payload.update({ collection: 'artikel', id: a.id, data: { status: 'draf' }, user: penulis, overrideAccess: false })
    expect(b.status).toBe('draf')
  })

  it('batas 5 terbitan per hari untuk akun baru', async () => {
    const baru = await buatUser(payload, { role: 'penulis', disetujuiPada: hariLalu(3) })
    for (let i = 0; i < 5; i++) await tulis(baru)
    await expect(tulis(baru)).rejects.toThrow('Batas 5 terbitan per hari untuk akun baru')
    // draf tidak dihitung dan tidak dibatasi
    expect((await tulis(baru, { status: 'draf' })).status).toBe('draf')
  })

  it('akun lama (40 hari) tidak dibatasi', async () => {
    const lama = await buatUser(payload, { role: 'penulis', disetujuiPada: hariLalu(40) })
    for (let i = 0; i < 6; i++) expect((await tulis(lama)).status).toBe('terbit')
  })

  it('publik hanya melihat yang terbit', async () => {
    const penulis = await buatUser(payload, { role: 'penulis' })
    await tulis(penulis)
    await tulis(penulis, { status: 'draf' })
    await tulis(penulis, { jenis: 'bersponsor' })
    const publik = await payload.find({ collection: 'artikel', overrideAccess: false })
    expect(publik.docs).toHaveLength(1)
    expect(publik.docs[0].status).toBe('terbit')
    const milik = await payload.find({ collection: 'artikel', user: penulis, overrideAccess: false })
    expect(milik.docs).toHaveLength(3)
  })

  it('penulis hanya mengubah miliknya', async () => {
    const a = await buatUser(payload, { role: 'penulis' })
    const b = await buatUser(payload, { role: 'penulis' })
    const artikelB = await tulis(b)
    await expect(
      payload.update({ collection: 'artikel', id: artikelB.id, data: { judul: 'Bajak' }, user: a, overrideAccess: false }),
    ).rejects.toThrow(Forbidden)
  })

  it('akun dibekukan menurunkan kontennya', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const penulis = await buatUser(payload, { role: 'penulis' })
    const lain = await buatUser(payload, { role: 'penulis' })
    const terbit = await tulis(penulis)
    const antre = await tulis(penulis, { jenis: 'bersponsor' })
    const draf = await tulis(penulis, { status: 'draf' })
    const milikLain = await tulis(lain)
    await payload.update({ collection: 'users', id: penulis.id, data: { status: 'dibekukan' }, user: admin, overrideAccess: false })
    const status = async (id: number) =>
      (await payload.findByID({ collection: 'artikel', id, overrideAccess: true })).status
    expect(await status(terbit.id)).toBe('diturunkan')
    expect(await status(antre.id)).toBe('diturunkan')
    expect(await status(draf.id)).toBe('draf')
    expect(await status(milikLain.id)).toBe('terbit')
  })

  it('pembekuan tidak membocorkan flag konteks percaya ke req', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const penulis = await buatUser(payload, { role: 'penulis' })
    const { turunkanKontenAkunBeku, KONTEKS_PERCAYA } = await import('@/collections/Users/hooks')
    const req = { payload, user: admin, context: {} } as never
    await turunkanKontenAkunBeku({
      doc: { ...penulis, status: 'dibekukan' },
      previousDoc: penulis,
      req,
      operation: 'update',
      collection: payload.collections.users.config,
      context: {},
    } as never)
    expect((req as { context: Record<string, unknown> }).context[KONTEKS_PERCAYA]).toBeUndefined()
  })
})

describe('artikel lewat REST', () => {
  it('POST /api/artikel oleh penulis menunggu -> 403 dan tidak tersimpan', async () => {
    const payload = await getTestPayload()
    await bersihkan(payload)
    const sampul = await buatSampul(payload)
    const acak = Math.random().toString(36).slice(2, 10)
    const penulis = await buatUser(payload, { role: 'penulis', status: 'disetujui', email: `${acak}@contoh.test`, password: `Sandi-${acak}-9!` })
    const { token } = await payload.login({ collection: 'users', data: { email: penulis.email, password: `Sandi-${acak}-9!` } })
    // Token lama dari saat akun masih disetujui; kini akun diturunkan ke menunggu (login baru sudah ditolak hook).
    await payload.update({ collection: 'users', id: penulis.id, data: { status: 'menunggu' }, overrideAccess: true })
    const { REST_POST } = await import('@payloadcms/next/routes')
    const { default: config } = await import('@/payload.config')
    const res = await REST_POST(config)(
      new Request('http://localhost/api/artikel', {
        method: 'POST',
        body: JSON.stringify({ judul: 'X', sampul: sampul.id, status: 'terbit' }),
        headers: { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ slug: ['artikel'] }) },
    )
    expect(res.status).toBe(403)
    expect((await payload.count({ collection: 'artikel', overrideAccess: true })).totalDocs).toBe(0)
  })
})
