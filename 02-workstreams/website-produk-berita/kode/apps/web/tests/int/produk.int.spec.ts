// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { Forbidden, ValidationError } from 'payload'
import type { Media, User } from '@/payload-types'
import { seedJenisProduk } from '@/collections/JenisProduk'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

const PNG_KECIL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
)

const idDari = (v: unknown) => (typeof v === 'object' && v !== null ? (v as { id: number }).id : (v as number))

// Pesan validasi field ada di error.data.errors, bukan di message ("The following field is invalid").
async function pesanValidasi(p: Promise<unknown>): Promise<string[]> {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  )
  expect(err).toBeInstanceOf(ValidationError)
  return (err as ValidationError).data.errors.map((e) => e.message)
}

describe('koleksi produk', () => {
  let payload: Payload
  let sampul: Media
  let jenis: Record<string, number>

  beforeAll(() => {
    process.env.DEMO_ORIGIN = 'https://demo.example.test'
  })

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
    await seedJenisProduk(payload)
    const semua = await payload.find({ collection: 'jenis-produk', limit: 10, overrideAccess: true })
    jenis = Object.fromEntries(semua.docs.map((j) => [j.slug as string, j.id]))
    const admin = await buatUser(payload, { role: 'admin' })
    sampul = await payload.create({
      collection: 'media',
      data: { alt: 'sampul' },
      file: { data: PNG_KECIL, mimetype: 'image/png', name: 'sampul.png', size: PNG_KECIL.length },
      user: admin,
      overrideAccess: false,
    })
  })

  const buat = (user: User | undefined, data: Record<string, unknown> = {}) =>
    payload.create({
      collection: 'produk',
      data: { nama: `Produk ${Math.random()}`, sampul: sampul.id, jenis: jenis.game, status: 'terbit', ...data } as never,
      user,
      overrideAccess: false,
    })

  const ubah = (user: User, id: number, data: Record<string, unknown>) =>
    payload.update({ collection: 'produk', id, data: data as never, user, overrideAccess: false })

  it('developer disetujui membuat game dan langsung terbit; pemilik otomatis', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    const lain = await buatUser(payload, { role: 'developer' })
    const p = await buat(dev, { pemilik: lain.id })
    expect(p.status).toBe('terbit')
    expect(p.slug).toBeTruthy()
    expect(idDari(p.pemilik)).toBe(dev.id)
  })

  it('developer membuat jenis non-game ditolak', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    await expect(buat(dev, { jenis: jenis.template })).rejects.toThrow('Developer hanya bisa menambahkan game')
    expect((await payload.count({ collection: 'produk', overrideAccess: true })).totalDocs).toBe(0)
  })

  it('admin boleh membuat jenis non-game', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const p = await buat(admin, { jenis: jenis.template })
    expect(idDari(p.jenis)).toBe(jenis.template)
    expect(idDari(p.pemilik)).toBe(admin.id)
  })

  it.each(['penulis'] as const)('%s tidak bisa membuat produk', async (role) => {
    const u = await buatUser(payload, { role })
    await expect(buat(u)).rejects.toThrow(Forbidden)
  })

  it.each(['menunggu', 'ditolak', 'dibekukan'] as const)('developer %s ditolak', async (status) => {
    const dev = await buatUser(payload, { role: 'developer', status })
    await expect(buat(dev)).rejects.toThrow(Forbidden)
  })

  it('demoUrl dari developer diabaikan tanpa error (create dan update)', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    const p = await buat(dev, { demoUrl: 'https://demo.example.test/x' })
    expect(p.demoUrl).toBeFalsy()
    const q = await ubah(dev, p.id, { demoUrl: 'https://demo.example.test/y', nama: 'Baru' })
    expect(q.demoUrl).toBeFalsy()
    expect(q.nama).toBe('Baru')
  })

  it('admin: demoUrl harus di DEMO_ORIGIN', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    expect(await pesanValidasi(buat(admin, { jenis: jenis.template, demoUrl: 'https://lain.example.test/x' }))).toContain('Demo harus berada di https://demo.example.test')
    expect(await pesanValidasi(buat(admin, { jenis: jenis.template, demoUrl: 'https://demo.example.test.evil.test/x' }))).toContain('Demo harus berada di https://demo.example.test')
    const p = await buat(admin, { jenis: jenis.template, demoUrl: 'https://demo.example.test/app' })
    expect(p.demoUrl).toBe('https://demo.example.test/app')
  })

  it('admin: demoUrl ditolak bila DEMO_ORIGIN tidak diatur', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const asli = process.env.DEMO_ORIGIN
    delete process.env.DEMO_ORIGIN
    try {
      expect(await pesanValidasi(buat(admin, { demoUrl: 'https://demo.example.test/x' }))).toContain('DEMO_ORIGIN belum diatur, demo tidak dapat diisi')
    } finally {
      process.env.DEMO_ORIGIN = asli
    }
  })

  it('trailerUrl wajib YouTube bila diisi; tautanToko wajib https', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    expect(await pesanValidasi(buat(dev, { trailerUrl: 'https://vimeo.com/1' }))).toContain('Trailer harus berupa URL YouTube')
    expect(await pesanValidasi(buat(dev, { tautanToko: [{ platform: 'steam', url: 'http://store.test/x' }] }))).toContain('URL tautan harus diawali https://')
    const p = await buat(dev, {
      trailerUrl: 'https://youtu.be/abc123',
      tautanToko: [{ platform: 'steam', url: 'https://store.steampowered.com/app/1' }],
    })
    expect(p.trailerUrl).toBe('https://youtu.be/abc123')
    expect(p.tautanToko).toHaveLength(1)
  })

  it('developer tidak bisa mengubah jenis ke non-game atau mengganti pemilik', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    const lain = await buatUser(payload, { role: 'developer' })
    const p = await buat(dev)
    await expect(ubah(dev, p.id, { jenis: jenis.template })).rejects.toThrow('Developer hanya bisa menambahkan game')
    const q = await ubah(dev, p.id, { pemilik: lain.id, nama: 'Ganti' })
    expect(idDari(q.pemilik)).toBe(dev.id)
  })

  it('developer tidak bisa mengubah produk milik developer lain', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    const lain = await buatUser(payload, { role: 'developer' })
    const p = await buat(dev)
    await expect(ubah(lain, p.id, { nama: 'Curi' })).rejects.toThrow()
    expect((await payload.findByID({ collection: 'produk', id: p.id, overrideAccess: true })).nama).toBe(p.nama)
  })

  it('developer boleh menurunkan ke draf, tetapi tidak menetapkan atau memulihkan diturunkan', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const dev = await buatUser(payload, { role: 'developer' })
    const p = await buat(dev)
    expect((await ubah(dev, p.id, { status: 'draf' })).status).toBe('draf')
    await expect(ubah(dev, p.id, { status: 'diturunkan' })).rejects.toThrow('Hanya admin yang dapat menurunkan produk.')
    await ubah(admin, p.id, { status: 'diturunkan' })
    await expect(ubah(dev, p.id, { status: 'terbit' })).rejects.toThrow(
      'Produk yang diturunkan hanya dapat dipulihkan oleh admin.',
    )
    await expect(ubah(dev, p.id, { status: 'draf' })).rejects.toThrow(
      'Produk yang diturunkan hanya dapat dipulihkan oleh admin.',
    )
  })

  it('unggulan hanya bisa diatur admin', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const dev = await buatUser(payload, { role: 'developer' })
    const p = await buat(dev, { unggulan: true })
    expect(p.unggulan).toBeFalsy()
    expect((await ubah(admin, p.id, { unggulan: true })).unggulan).toBe(true)
  })

  it('pembaca anonim hanya melihat produk terbit; pemilik juga melihat drafnya', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    await buat(dev, { status: 'terbit' })
    await buat(dev, { status: 'draf' })
    const anon = await payload.find({ collection: 'produk', overrideAccess: false })
    expect(anon.docs.map((d) => d.status)).toEqual(['terbit'])
    const milik = await payload.find({ collection: 'produk', user: dev, overrideAccess: false })
    expect(milik.totalDocs).toBe(2)
  })

  it('developer tidak bisa menghapus produk', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    const p = await buat(dev)
    await expect(
      payload.delete({ collection: 'produk', id: p.id, user: dev, overrideAccess: false }),
    ).rejects.toThrow(Forbidden)
  })

  it('developer dibekukan -> produk terbitnya diturunkan, draf tetap', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    const dev = await buatUser(payload, { role: 'developer' })
    const lain = await buatUser(payload, { role: 'developer' })
    const terbit = await buat(dev)
    const draf = await buat(dev, { status: 'draf' })
    const milikLain = await buat(lain)
    await payload.update({ collection: 'users', id: dev.id, data: { status: 'dibekukan' }, user: admin, overrideAccess: false })
    const cek = (id: number) => payload.findByID({ collection: 'produk', id, overrideAccess: true })
    expect((await cek(terbit.id)).status).toBe('diturunkan')
    expect((await cek(draf.id)).status).toBe('draf')
    expect((await cek(milikLain.id)).status).toBe('terbit')
  })

  it('artikel boleh menautkan produkTerkait (penulis)', async () => {
    const dev = await buatUser(payload, { role: 'developer' })
    const penulis = await buatUser(payload, { role: 'penulis' })
    const p = await buat(dev)
    const a = await payload.create({
      collection: 'artikel',
      data: { judul: 'Ulasan', sampul: sampul.id, status: 'terbit', produkTerkait: p.id } as never,
      user: penulis,
      overrideAccess: false,
    })
    expect(idDari(a.produkTerkait)).toBe(p.id)
  })

  it('REST: developer berstatus menunggu ditolak 403 dan tidak ada yang tersimpan', async () => {
    const acak = Math.random().toString(36).slice(2, 10)
    const dev = await buatUser(payload, { role: 'developer', status: 'disetujui', email: `${acak}@contoh.test`, password: `Sandi-${acak}-9!` })
    const { token } = await payload.login({ collection: 'users', data: { email: dev.email, password: `Sandi-${acak}-9!` } })
    // Token lama dari saat akun masih disetujui; kini akun diturunkan ke menunggu (login baru sudah ditolak hook).
    await payload.update({ collection: 'users', id: dev.id, data: { status: 'menunggu' }, overrideAccess: true })
    const { REST_POST } = await import('@payloadcms/next/routes')
    const { default: config } = await import('@/payload.config')
    const res = await REST_POST(config)(
      new Request('http://localhost/api/produk', {
        method: 'POST',
        body: JSON.stringify({ nama: 'X', sampul: sampul.id, jenis: jenis.game, status: 'terbit' }),
        headers: { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' },
      }),
      { params: Promise.resolve({ slug: ['produk'] }) },
    )
    expect(res.status).toBe(403)
    expect((await payload.count({ collection: 'produk', overrideAccess: true })).totalDocs).toBe(0)
  })
})
