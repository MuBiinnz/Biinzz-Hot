import type { Payload, RequiredDataFromCollectionSlug } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { MASA_BERLAKU_UNDANGAN_MS, buatUndangan } from '@/lib/pengguna/undangan'
import type { User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let superAdmin: User
let admin: User

const SANDI = 'kata-sandi-test-123'

const dataAkun = (d: Partial<RequiredDataFromCollectionSlug<'users'>>) =>
  d as RequiredDataFromCollectionSlug<'users'>

const audit = async (entityId: number, action: string) =>
  (
    await payload.find({
      collection: 'audit-logs',
      overrideAccess: true,
      where: {
        and: [
          { entityType: { equals: 'users' } },
          { entityId: { equals: String(entityId) } },
          { action: { equals: action } },
        ],
      },
      depth: 0,
    })
  ).docs

beforeAll(async () => {
  payload = await getTestPayload()
  superAdmin = await buatPengguna(payload, 'super-admin')
  admin = await buatPengguna(payload, 'admin')
})

describe('pendaftaran publik mati (K3)', () => {
  it('tanpa sesi atau sebagai contributor tidak bisa membuat akun', async () => {
    const kontributor = await buatPengguna(payload, 'contributor')
    const data = dataAkun({
      name: 'Penyusup',
      email: `penyusup-${Date.now()}@test.local`,
      password: SANDI,
    })
    await expect(
      payload.create({ collection: 'users', overrideAccess: false, data }),
    ).rejects.toThrow()
    await expect(
      payload.create({ collection: 'users', overrideAccess: false, user: kontributor, data }),
    ).rejects.toThrow()
  })
})

describe('undangan kontributor (EDT-06)', () => {
  it('tautan undangan berlaku 72 jam dan bisa dipakai sekali untuk mengatur kata sandi', async () => {
    const baru = await payload.create({
      collection: 'users',
      overrideAccess: false,
      user: admin,
      data: dataAkun({
        name: 'Kontributor Diundang',
        email: `diundang-${Date.now()}@test.local`,
        password: 'sandi-sementara-acak-123',
        role: 'contributor',
      }),
    })
    const mulai = Date.now()
    const hasil = await buatUndangan(payload, baru)
    expect(hasil.terkirim).toBe(false) // adapter email belum terpasang di test
    expect(hasil.tautan).toMatch(/\/admin\/reset\/[0-9a-f]+$/)
    const kedaluwarsa = new Date(hasil.berlakuSampai).getTime()
    expect(kedaluwarsa - mulai).toBeGreaterThanOrEqual(MASA_BERLAKU_UNDANGAN_MS - 5_000)

    const token = hasil.tautan.split('/').at(-1) as string
    await payload.resetPassword({
      collection: 'users',
      data: { token, password: 'sandi-pilihan-sendiri-456' },
      overrideAccess: true,
    })
    const login = await payload.login({
      collection: 'users',
      data: { email: baru.email, password: 'sandi-pilihan-sendiri-456' },
    })
    expect(login.user?.id).toBe(baru.id)

    // Token sekali pakai.
    await expect(
      payload.resetPassword({
        collection: 'users',
        data: { token, password: 'sandi-lain-789' },
        overrideAccess: true,
      }),
    ).rejects.toThrow()

    expect(await audit(baru.id, 'pengguna.dibuat')).toHaveLength(1)
  })

  it('tautan baru membatalkan tautan lama', async () => {
    const u = await buatPengguna(payload, 'contributor')
    const lama = (await buatUndangan(payload, u)).tautan.split('/').at(-1) as string
    await buatUndangan(payload, u)
    await expect(
      payload.resetPassword({
        collection: 'users',
        data: { token: lama, password: 'sandi-baru-123' },
        overrideAccess: true,
      }),
    ).rejects.toThrow()
  })
})

describe('kunci login (brute force)', () => {
  it('5 kali gagal mengunci akun; kata sandi benar pun ditolak selama terkunci', async () => {
    const u = await buatPengguna(payload, 'contributor')
    for (let i = 0; i < 5; i++) {
      await expect(
        payload.login({ collection: 'users', data: { email: u.email, password: 'salah-salah' } }),
      ).rejects.toThrow()
    }
    await expect(
      payload.login({ collection: 'users', data: { email: u.email, password: SANDI } }),
    ).rejects.toThrow(/locked/i)
  })
})

describe('audit perubahan akun (TDD §8)', () => {
  it('perubahan peran dan status tercatat dengan aktor; ubah nama tidak', async () => {
    const u = await buatPengguna(payload, 'contributor')
    await payload.update({
      collection: 'users',
      id: u.id,
      overrideAccess: false,
      user: superAdmin,
      data: { role: 'editor', name: 'Nama Baru' },
    })
    await payload.update({
      collection: 'users',
      id: u.id,
      overrideAccess: false,
      user: superAdmin,
      data: { status: 'nonaktif' },
    })
    const peran = await audit(u.id, 'pengguna.peran')
    expect(peran).toHaveLength(1)
    expect(peran[0]).toMatchObject({
      actor: superAdmin.id,
      meta: { dari: 'contributor', ke: 'editor' },
    })
    expect(await audit(u.id, 'pengguna.status')).toHaveLength(1)
  })

  it('penghapusan akun tercatat', async () => {
    const u = await buatPengguna(payload, 'contributor')
    await payload.delete({ collection: 'users', id: u.id, overrideAccess: false, user: superAdmin })
    expect(await audit(u.id, 'pengguna.dihapus')).toHaveLength(1)
  })
})
