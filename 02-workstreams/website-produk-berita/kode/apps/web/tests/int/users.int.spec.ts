import { beforeEach, describe, expect, it } from 'vitest'
import { sql } from '@payloadcms/db-postgres'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

const dataDasar = () => {
  const acak = Math.random().toString(36).slice(2, 10)
  return { email: `${acak}@contoh.test`, password: `Sandi-${acak}-9!`, nama: `Daftar ${acak}` }
}

describe('koleksi users', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('pendaftar anonim selalu berstatus menunggu', async () => {
    const payload = await getTestPayload()
    await buatUser(payload, { role: 'admin' })
    const user = await payload.create({
      collection: 'users',
      data: { ...dataDasar(), role: 'penulis', status: 'disetujui' },
      overrideAccess: false,
    })
    expect(user.status).toBe('menunggu')
  })

  it('pendaftar anonim tidak bisa menjadi admin', async () => {
    const payload = await getTestPayload()
    await buatUser(payload, { role: 'admin' })
    await expect(
      payload.create({
        collection: 'users',
        data: { ...dataDasar(), role: 'admin', status: 'menunggu' },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('pengguna pertama (DB kosong) boleh menjadi admin, berikutnya ditolak', async () => {
    const payload = await getTestPayload()
    const pertama = await payload.create({
      collection: 'users',
      data: { ...dataDasar(), role: 'admin', status: 'menunggu' },
      overrideAccess: false,
    })
    expect(pertama.role).toBe('admin')
    expect(pertama.status).toBe('disetujui')
    await expect(
      payload.create({
        collection: 'users',
        data: { ...dataDasar(), role: 'admin', status: 'menunggu' },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('kontributor tidak bisa mengubah role/status sendiri', async () => {
    const payload = await getTestPayload()
    const penulis = await buatUser(payload, { role: 'penulis', status: 'menunggu' })
    await payload.update({
      collection: 'users',
      id: penulis.id,
      data: { status: 'disetujui', role: 'admin' },
      overrideAccess: false,
      user: { ...penulis, collection: 'users' },
    })
    const sesudah = await payload.findByID({ collection: 'users', id: penulis.id, overrideAccess: true })
    expect(sesudah.status).toBe('menunggu')
    expect(sesudah.role).toBe('penulis')
  })

  it('admin menyetujui mengisi disetujuiPada', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const penulis = await buatUser(payload, { role: 'penulis', status: 'menunggu' })
    const hasil = await payload.update({
      collection: 'users',
      id: penulis.id,
      data: { status: 'disetujui' },
      overrideAccess: false,
      user: { ...admin, collection: 'users' },
    })
    expect(hasil.disetujuiPada?.slice(0, 10)).toBe(new Date().toISOString().slice(0, 10))
  })

  it('rekening hanya terbaca pemilik dan admin', async () => {
    const payload = await getTestPayload()
    const rekening = { bank: 'BCA', nomor: '1234567890', atasNama: 'Budi' }
    const a = await buatUser(payload, { role: 'penulis' })
    const b = await buatUser(payload, { role: 'penulis', rekening })
    const admin = await buatUser(payload, { role: 'admin' })

    const dilihatA = await payload.findByID({
      collection: 'users',
      id: b.id,
      overrideAccess: false,
      user: { ...a, collection: 'users' },
    })
    expect(dilihatA.rekening).toBeUndefined()

    const dilihatB = await payload.findByID({
      collection: 'users',
      id: b.id,
      overrideAccess: false,
      user: { ...b, collection: 'users' },
    })
    expect(dilihatB.rekening?.nomor).toBe('1234567890')

    const dilihatAdmin = await payload.findByID({
      collection: 'users',
      id: b.id,
      overrideAccess: false,
      user: { ...admin, collection: 'users' },
    })
    expect(dilihatAdmin.rekening?.nomor).toBe('1234567890')
  })

  it('nomor rekening tersimpan terenkripsi', async () => {
    const payload = await getTestPayload()
    await buatUser(payload, {
      role: 'penulis',
      rekening: { bank: 'BCA', nomor: '1234567890', atasNama: 'Budi' },
    })
    const res = await payload.db.drizzle.execute(sql`select rekening_nomor from users`)
    const baris = res.rows as { rekening_nomor: string }[]
    expect(baris).toHaveLength(1)
    expect(baris[0].rekening_nomor).not.toBe('1234567890')
    expect(baris[0].rekening_nomor.split(':')).toHaveLength(3)
  })

  it('update field lain tidak merusak rekening terenkripsi', async () => {
    const payload = await getTestPayload()
    const u = await buatUser(payload, {
      role: 'penulis',
      rekening: { bank: 'BCA', nomor: '1234567890', atasNama: 'Budi' },
    })
    await payload.update({
      collection: 'users',
      id: u.id,
      data: { bio: 'Halo' },
      overrideAccess: false,
      user: { ...u, collection: 'users' },
    })
    const baca = await payload.findByID({ collection: 'users', id: u.id, overrideAccess: true })
    expect(baca.rekening?.nomor).toBe('1234567890')
  })

  it('anonim hanya melihat akun disetujui dan tanpa email', async () => {
    const payload = await getTestPayload()
    await buatUser(payload, { role: 'penulis', status: 'menunggu' })
    const aktif = await buatUser(payload, { role: 'penulis' })
    const res = await payload.find({ collection: 'users', overrideAccess: false })
    expect(res.docs.map((d) => d.id)).toEqual([aktif.id])
    expect(res.docs[0].email).toBeUndefined()
  })

  it('dua pendaftaran admin anonim serentak di DB kosong menghasilkan satu admin', async () => {
    const payload = await getTestPayload()
    const hasil = await Promise.allSettled(
      Array.from({ length: 2 }, () =>
        payload.create({
          collection: 'users',
          data: { ...dataDasar(), role: 'admin', status: 'menunggu' },
          overrideAccess: false,
        }),
      ),
    )
    expect(hasil.filter((h) => h.status === 'fulfilled')).toHaveLength(1)
    const admin = await payload.find({
      collection: 'users',
      where: { role: { equals: 'admin' } },
      overrideAccess: true,
    })
    expect(admin.totalDocs).toBe(1)
  })

  it('pendaftar pertama anonim selalu menjadi admin disetujui, apa pun role-nya', async () => {
    const payload = await getTestPayload()
    const tanpaRole = await payload.create({
      collection: 'users',
      data: dataDasar() as never,
      overrideAccess: false,
    })
    expect([tanpaRole.role, tanpaRole.status]).toEqual(['admin', 'disetujui'])
    await bersihkan(payload)
    const penulis = await payload.create({
      collection: 'users',
      data: { ...dataDasar(), role: 'penulis', status: 'menunggu' },
      overrideAccess: false,
    })
    expect([penulis.role, penulis.status]).toEqual(['admin', 'disetujui'])
  })
})
