import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload

beforeAll(async () => {
  payload = await getTestPayload()
})

describe('users: pendaftaran & peran', () => {
  it('pengguna pertama otomatis menjadi super-admin', async () => {
    await payload.delete({
      collection: 'users',
      where: { id: { exists: true } },
      overrideAccess: true,
    })
    const pertama = await payload.create({
      collection: 'users',
      overrideAccess: true,
      // Sengaja meminta peran contributor: hook tetap harus menjadikannya super-admin.
      data: {
        name: 'Pemilik',
        email: 'pemilik@test.local',
        password: 'kata-sandi-test-123',
        role: 'contributor',
        status: 'aktif',
      },
    })
    expect(pertama.role).toBe('super-admin')
    expect(pertama.slugPenulis).toBe('pemilik')
  })

  it('visitor tidak bisa mendaftar (tidak ada pendaftaran publik)', async () => {
    await expect(
      payload.create({
        collection: 'users',
        overrideAccess: false,
        data: {
          name: 'Asing',
          email: 'asing@test.local',
          password: 'kata-sandi-test-123',
          role: 'contributor',
          status: 'aktif',
        },
      }),
    ).rejects.toThrow()
  })

  it('admin bisa membuat editor, tetapi tidak bisa membuat super-admin', async () => {
    const admin = await buatPengguna(payload, 'admin')
    const editor = await payload.create({
      collection: 'users',
      overrideAccess: false,
      user: admin,
      data: {
        name: 'Editor Baru',
        email: 'editor-baru@test.local',
        password: 'kata-sandi-test-123',
        role: 'editor',
        status: 'aktif',
      },
    })
    expect(editor.role).toBe('editor')

    await expect(
      payload.create({
        collection: 'users',
        overrideAccess: false,
        user: admin,
        data: {
          name: 'Calon SA',
          email: 'calon-sa@test.local',
          password: 'kata-sandi-test-123',
          role: 'super-admin',
          status: 'aktif',
        },
      }),
    ).rejects.toThrow(/super-admin/)
  })

  it('admin tidak bisa mengubah akun super-admin', async () => {
    const admin = await buatPengguna(payload, 'admin')
    const sa = await buatPengguna(payload, 'super-admin')
    await expect(
      payload.update({
        collection: 'users',
        id: sa.id,
        overrideAccess: false,
        user: admin,
        data: { name: 'Diubah' },
      }),
    ).rejects.toThrow()
  })
})

describe('users: kepemilikan & eskalasi', () => {
  let a: User
  let b: User

  beforeAll(async () => {
    a = await buatPengguna(payload, 'contributor')
    b = await buatPengguna(payload, 'contributor')
  })

  it('contributor hanya bisa melihat akunnya sendiri', async () => {
    const hasil = await payload.find({
      collection: 'users',
      overrideAccess: false,
      user: a,
      limit: 100,
    })
    expect(hasil.docs.map((d) => d.id)).toEqual([a.id])
  })

  it('contributor tidak bisa membaca akun contributor lain lewat ID', async () => {
    await expect(
      payload.findByID({ collection: 'users', id: b.id, overrideAccess: false, user: a }),
    ).rejects.toThrow()
  })

  it('contributor bisa mengubah namanya sendiri', async () => {
    const hasil = await payload.update({
      collection: 'users',
      id: a.id,
      overrideAccess: false,
      user: a,
      data: { name: 'Nama Baru A' },
    })
    expect(hasil.name).toBe('Nama Baru A')
  })

  it('contributor tidak bisa menaikkan peran, status, atau izin iklannya sendiri', async () => {
    await payload.update({
      collection: 'users',
      id: a.id,
      overrideAccess: false,
      user: a,
      data: { role: 'super-admin', status: 'aktif', canManageAds: true },
    })
    const segar = await payload.findByID({ collection: 'users', id: a.id, overrideAccess: true })
    expect(segar.role).toBe('contributor')
    expect(segar.canManageAds).toBe(false)
  })

  it('contributor tidak bisa mengubah akun contributor lain', async () => {
    await expect(
      payload.update({
        collection: 'users',
        id: b.id,
        overrideAccess: false,
        user: a,
        data: { name: 'X' },
      }),
    ).rejects.toThrow()
  })

  it('editor bisa melihat semua pengguna', async () => {
    const editor = await buatPengguna(payload, 'editor')
    const hasil = await payload.find({
      collection: 'users',
      overrideAccess: false,
      user: editor,
      limit: 100,
    })
    expect(hasil.docs.length).toBeGreaterThan(2)
  })
})

describe('users: login', () => {
  it('akun nonaktif tidak bisa login', async () => {
    const u = await buatPengguna(payload, 'contributor', { status: 'nonaktif' })
    await expect(
      payload.login({
        collection: 'users',
        data: { email: u.email, password: 'kata-sandi-test-123' },
      }),
    ).rejects.toThrow(/nonaktif/)
  })

  it('akun terkunci setelah 5 kali salah password', async () => {
    const u = await buatPengguna(payload, 'contributor')
    for (let i = 0; i < 5; i++) {
      await expect(
        payload.login({
          collection: 'users',
          data: { email: u.email, password: 'salah-salah-salah' },
        }),
      ).rejects.toThrow()
    }
    await expect(
      payload.login({
        collection: 'users',
        data: { email: u.email, password: 'kata-sandi-test-123' },
      }),
    ).rejects.toThrow(/lock/i)
  })
})

describe('users: slug penulis', () => {
  it('nama kembar menghasilkan slug unik dengan sufiks', async () => {
    const data = {
      name: 'Nama Kembar',
      password: 'kata-sandi-test-123',
      role: 'contributor' as const,
      status: 'aktif' as const,
    }
    const u1 = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { ...data, email: 'k1@test.local' },
    })
    const u2 = await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { ...data, email: 'k2@test.local' },
    })
    expect(u1.slugPenulis).toBe('nama-kembar')
    expect(u2.slugPenulis).toBe('nama-kembar-2')
  })

  it('menyimpan ulang tanpa mengubah nama tidak mengubah slug', async () => {
    const u = await buatPengguna(payload, 'editor', { name: 'Slug Stabil' })
    const lagi = await payload.update({
      collection: 'users',
      id: u.id,
      overrideAccess: true,
      data: { bio: 'halo' },
    })
    expect(lagi.slugPenulis).toBe(u.slugPenulis)
  })
})
