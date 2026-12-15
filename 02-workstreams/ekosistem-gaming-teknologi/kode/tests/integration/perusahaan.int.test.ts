import type { Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  ambilHalaman,
  ambilLayanan,
  ambilPortofolio,
  daftarLayanan,
  daftarPortofolio,
  halamanTerbit,
} from '@/lib/perusahaan/query'
import { LAYANAN_AWAL, pastikanLayananAwal } from '@/seed/layanan-awal'
import type { User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let admin: User
let editor: User

beforeAll(async () => {
  payload = await getTestPayload()
  admin = await buatPengguna(payload, 'admin')
  editor = await buatPengguna(payload, 'editor')
})

describe('akses konten perusahaan (TDD §5.2)', () => {
  it('admin bisa membuat layanan; editor dan visitor tidak', async () => {
    const l = await payload.create({
      collection: 'services',
      overrideAccess: false,
      user: admin,
      data: { title: 'Layanan Uji Akses', summary: 'Ringkasan.' },
    })
    expect(l.slug).toBe('layanan-uji-akses')
    expect(l.published).toBe(false)
    for (const user of [editor, undefined]) {
      await expect(
        payload.create({
          collection: 'services',
          overrideAccess: false,
          user,
          data: { title: 'Tidak boleh', summary: 'x' },
        }),
      ).rejects.toThrow()
    }
  })

  it('visitor hanya melihat yang published', async () => {
    await payload.create({
      collection: 'services',
      overrideAccess: true,
      data: { title: 'Layanan Tersembunyi', summary: 'x', published: false },
    })
    await payload.create({
      collection: 'services',
      overrideAccess: true,
      data: { title: 'Layanan Tampil', summary: 'x', published: true },
    })
    const judul = (await daftarLayanan()).map((l) => l.title)
    expect(judul).toContain('Layanan Tampil')
    expect(judul).not.toContain('Layanan Tersembunyi')
    expect(await ambilLayanan('layanan-tersembunyi')).toBeNull()
    expect((await ambilLayanan('layanan-tampil'))?.title).toBe('Layanan Tampil')
  })

  it('URL portofolio wajib http(s) dan hanya yang published tampil', async () => {
    await expect(
      payload.create({
        collection: 'portfolio-items',
        overrideAccess: true,
        data: { title: 'Jahat', description: 'x', url: 'javascript:alert(1)' },
      }),
    ).rejects.toThrow()
    await payload.create({
      collection: 'portfolio-items',
      overrideAccess: true,
      data: { title: 'Proyek Tampil', description: 'x', url: 'https://contoh.id', published: true },
    })
    await payload.create({
      collection: 'portfolio-items',
      overrideAccess: true,
      data: { title: 'Proyek Draft', description: 'x' },
    })
    const judul = (await daftarPortofolio()).map((p) => p.title)
    expect(judul).toContain('Proyek Tampil')
    expect(judul).not.toContain('Proyek Draft')
    expect(await ambilPortofolio('proyek-draft')).toBeNull()
  })
})

describe('halaman CMS', () => {
  it('halaman belum terbit tidak tampil dan tidak masuk menu/footer', async () => {
    await payload.create({
      collection: 'pages',
      overrideAccess: true,
      data: { title: 'Kebijakan Privasi', slug: 'kebijakan-privasi' },
    })
    await payload.create({
      collection: 'pages',
      overrideAccess: true,
      data: { title: 'Tentang Kami', slug: 'tentang', published: true },
    })
    expect(await ambilHalaman('kebijakan-privasi')).toBeNull()
    expect((await ambilHalaman('tentang'))?.title).toBe('Tentang Kami')
    const terbit = await halamanTerbit()
    expect(terbit.has('tentang')).toBe(true)
    expect(terbit.has('kebijakan-privasi')).toBe(false)
  })
})

describe('seed layanan awal', () => {
  it('8 layanan dokumen induk, idempoten', async () => {
    const a = await pastikanLayananAwal(payload, false)
    const b = await pastikanLayananAwal(payload, false)
    expect(a).toHaveLength(LAYANAN_AWAL.length)
    expect(b.map((l) => l.id)).toEqual(a.map((l) => l.id))
  })
})
