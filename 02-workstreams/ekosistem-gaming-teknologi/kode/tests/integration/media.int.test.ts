import type { Payload } from 'payload'
import sharp from 'sharp'
import { beforeAll, describe, expect, it } from 'vitest'

import type { User } from '@/payload-types'

import { buatPengguna, getTestPayload } from './helpers'

let payload: Payload
let a: User
let b: User

const pngKecil = () =>
  sharp({ create: { width: 900, height: 600, channels: 3, background: '#3355ff' } })
    .png()
    .toBuffer()

const berkas = (data: Buffer, mimetype: string, name: string) => ({
  data,
  mimetype,
  name,
  size: data.length,
})

beforeAll(async () => {
  payload = await getTestPayload()
  a = await buatPengguna(payload, 'contributor')
  b = await buatPengguna(payload, 'contributor')
})

describe('media: upload', () => {
  it('contributor bisa upload PNG: nama diacak, dikonversi ke webp, ukuran turunan dibuat', async () => {
    const doc = await payload.create({
      collection: 'media',
      overrideAccess: false,
      user: a,
      data: { alt: 'Gambar uji' },
      file: berkas(await pngKecil(), 'image/png', 'Foto Liburan Saya.png'),
    })
    expect(doc.filename).toMatch(/^[0-9a-f-]{36}\.webp$/)
    expect(doc.mimeType).toBe('image/webp')
    expect(doc.sizes?.w400?.filename).toBeTruthy()
    expect(doc.sizes?.w1600?.width).toBe(900) // tidak diperbesar melebihi ukuran asli
    const pengunggah = typeof doc.uploadedBy === 'object' ? doc.uploadedBy?.id : doc.uploadedBy
    expect(pengunggah).toBe(a.id)
  })

  it('menolak SVG', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    )
    await expect(
      payload.create({
        collection: 'media',
        overrideAccess: false,
        user: a,
        data: { alt: 'svg' },
        file: berkas(svg, 'image/svg+xml', 'x.svg'),
      }),
    ).rejects.toThrow()
  })

  it('menolak file teks yang menyamar sebagai PNG', async () => {
    await expect(
      payload.create({
        collection: 'media',
        overrideAccess: false,
        user: a,
        data: { alt: 'palsu' },
        file: berkas(Buffer.from('ini bukan gambar sama sekali'), 'image/png', 'palsu.png'),
      }),
    ).rejects.toThrow()
  })

  it('menolak file lebih dari 5 MB', async () => {
    const acak = Buffer.alloc(1600 * 1300 * 3)
    for (let i = 0; i < acak.length; i++) acak[i] = (i * 2654435761) >>> 24
    const besar = await sharp(acak, { raw: { width: 1600, height: 1300, channels: 3 } })
      .png({ compressionLevel: 0 })
      .toBuffer()
    expect(besar.length).toBeGreaterThan(5 * 1024 * 1024)
    await expect(
      payload.create({
        collection: 'media',
        overrideAccess: false,
        user: a,
        data: { alt: 'besar' },
        file: berkas(besar, 'image/png', 'besar.png'),
      }),
    ).rejects.toThrow(/5 MB/)
  })

  it('alt wajib diisi', async () => {
    await expect(
      payload.create({
        collection: 'media',
        overrideAccess: false,
        user: a,
        data: {} as { alt: string },
        file: berkas(await pngKecil(), 'image/png', 'tanpa-alt.png'),
      }),
    ).rejects.toThrow()
  })

  it('visitor tidak bisa upload', async () => {
    await expect(
      payload.create({
        collection: 'media',
        overrideAccess: false,
        data: { alt: 'x' },
        file: berkas(await pngKecil(), 'image/png', 'x.png'),
      }),
    ).rejects.toThrow()
  })

  it('contributor tidak bisa menghapus media milik contributor lain', async () => {
    const milikA = await payload.create({
      collection: 'media',
      overrideAccess: false,
      user: a,
      data: { alt: 'milik A' },
      file: berkas(await pngKecil(), 'image/png', 'a.png'),
    })
    await expect(
      payload.delete({ collection: 'media', id: milikA.id, overrideAccess: false, user: b }),
    ).rejects.toThrow()
  })
})
