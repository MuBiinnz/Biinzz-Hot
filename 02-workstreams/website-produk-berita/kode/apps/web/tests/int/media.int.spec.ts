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
})
