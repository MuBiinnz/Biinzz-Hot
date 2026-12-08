// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

// PNG 1x1 valid (CRC benar)
const PNG_KECIL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
)

const unggah = (payload: Payload, user: User, data: Buffer, mimetype: string, name: string) =>
  payload.create({
    collection: 'media',
    data: { alt: 'uji' },
    file: { data, mimetype, name, size: data.length },
    user,
    overrideAccess: false,
  })

describe('koleksi media', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  it('penulis disetujui boleh mengunggah png kecil', async () => {
    const payload = await getTestPayload()
    const penulis = await buatUser(payload, { role: 'penulis' })
    const media = await unggah(payload, penulis, PNG_KECIL, 'image/png', 'kecil.png')
    expect(media.mimeType).toBe('image/png')
  })

  it('svg ditolak', async () => {
    const payload = await getTestPayload()
    const penulis = await buatUser(payload, { role: 'penulis' })
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
    await expect(unggah(payload, penulis, svg, 'image/svg+xml', 'x.svg')).rejects.toThrow()
  })

  it('png 6 MB ditolak', async () => {
    const payload = await getTestPayload()
    const penulis = await buatUser(payload, { role: 'penulis' })
    const besar = Buffer.concat([PNG_KECIL, Buffer.alloc(6 * 1024 * 1024)])
    await expect(unggah(payload, penulis, besar, 'image/png', 'besar.png')).rejects.toThrow()
  })

  it('penulis menunggu tidak boleh mengunggah', async () => {
    const payload = await getTestPayload()
    const penulis = await buatUser(payload, { role: 'penulis', status: 'menunggu' })
    await expect(unggah(payload, penulis, PNG_KECIL, 'image/png', 'a.png')).rejects.toThrow()
  })

  it('anonim tidak boleh mengunggah', async () => {
    const payload = await getTestPayload()
    await expect(
      payload.create({
        collection: 'media',
        data: { alt: 'uji' },
        file: { data: PNG_KECIL, mimetype: 'image/png', name: 'a.png', size: PNG_KECIL.length },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('media publik bisa dibaca anonim', async () => {
    const payload = await getTestPayload()
    const admin = await buatUser(payload, { role: 'admin' })
    const media = await unggah(payload, admin, PNG_KECIL, 'image/png', 'b.png')
    const baca = await payload.findByID({ collection: 'media', id: media.id, overrideAccess: false })
    expect(baca.id).toBe(media.id)
  })

  it('svg berkedok image/png dengan nama a.png ditolak (berdasar isi)', async () => {
    const payload = await getTestPayload()
    const penulis = await buatUser(payload, { role: 'penulis' })
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
    await expect(unggah(payload, penulis, svg, 'image/png', 'a.png')).rejects.toThrow()
    expect((await payload.count({ collection: 'media' })).totalDocs).toBe(0)
  })
})

describe('media lewat REST multipart', () => {
  beforeEach(async () => {
    await bersihkan(await getTestPayload())
  })

  const kirim = async (data: Buffer, mimetype: string, name: string) => {
    const payload = await getTestPayload()
    const acak = Math.random().toString(36).slice(2, 10)
    const penulis = await buatUser(payload, { role: 'penulis', email: `${acak}@contoh.test`, password: `Sandi-${acak}-9!` })
    const { token } = await payload.login({
      collection: 'users',
      data: { email: penulis.email, password: `Sandi-${acak}-9!` },
    })
    const { REST_POST } = await import('@payloadcms/next/routes')
    const { default: config } = await import('@/payload.config')
    const form = new FormData()
    form.append('_payload', JSON.stringify({ alt: 'uji' }))
    form.append('file', new Blob([new Uint8Array(data)], { type: mimetype }), name)
    const res = await REST_POST(config)(
      new Request('http://localhost/api/media', {
        method: 'POST',
        body: form,
        headers: { Authorization: `JWT ${token}` },
      }),
      { params: Promise.resolve({ slug: ['media'] }) },
    )
    const tersimpan = (await payload.count({ collection: 'media', overrideAccess: true })).totalDocs
    return { status: res.status, tersimpan }
  }

  it('png kecil diterima (kontrol harness)', async () => {
    const { status, tersimpan } = await kirim(PNG_KECIL, 'image/png', 'ok.png')
    expect(status).toBe(201)
    expect(tersimpan).toBe(1)
  })

  it('png di atas 5 MB ditolak dan tidak tersimpan', async () => {
    const besar = Buffer.concat([PNG_KECIL, Buffer.alloc(6 * 1024 * 1024)])
    const { status, tersimpan } = await kirim(besar, 'image/png', 'besar.png')
    expect(status).toBeGreaterThanOrEqual(400)
    expect(tersimpan).toBe(0)
  })

  it('svg ditolak dan tidak tersimpan', async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
    const { status, tersimpan } = await kirim(svg, 'image/svg+xml', 'x.svg')
    expect(status).toBeGreaterThanOrEqual(400)
    expect(tersimpan).toBe(0)
  })
})
