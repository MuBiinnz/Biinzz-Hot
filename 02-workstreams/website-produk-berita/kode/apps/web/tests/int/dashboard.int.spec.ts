// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { ringkasanDashboard } from '@/lib/dashboard'
import { bersihkan, buatUser, getTestPayload } from '../helpers/payload'

const PNG_KECIL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC',
  'base64',
)

describe('ringkasanDashboard', () => {
  let payload: Payload

  beforeEach(async () => {
    payload = await getTestPayload()
    await bersihkan(payload)
  })

  it('menghitung pendaftar menunggu, laporan baru, brief baru, dan artikel menunggu persetujuan', async () => {
    const admin = await buatUser(payload, { role: 'admin' })
    await buatUser(payload, { role: 'penulis', status: 'menunggu' })
    await buatUser(payload, { role: 'developer', status: 'menunggu' })
    const penulis = await buatUser(payload, { role: 'penulis' })
    const sampul = await payload.create({
      collection: 'media',
      data: { alt: 'sampul' },
      file: { data: PNG_KECIL, mimetype: 'image/png', name: 'sampul.png', size: PNG_KECIL.length },
      user: admin,
      overrideAccess: false,
    })
    for (const status of ['menunggu-persetujuan', 'draf'] as const) {
      await payload.create({
        collection: 'artikel',
        data: { judul: `A ${status}`, sampul: sampul.id, penulis: penulis.id, status } as never,
        overrideAccess: true,
      })
    }
    await payload.create({
      collection: 'laporan',
      data: { jenisTarget: 'artikel', idTarget: '1', alasan: 'a' } as never,
      overrideAccess: true,
    })
    await payload.create({
      collection: 'laporan',
      data: { jenisTarget: 'produk', idTarget: '2', alasan: 'b', status: 'ditangani' },
      overrideAccess: true,
    })
    for (let i = 0; i < 3; i++) {
      await payload.create({
        collection: 'brief',
        data: { nama: `B${i}`, kontakWa: '0812', jenisWebsite: 'landing-page' } as never,
        overrideAccess: true,
      })
    }
    expect(await ringkasanDashboard(payload)).toEqual({
      pendaftarMenunggu: 2,
      laporanBaru: 1,
      briefBaru: 3,
      menungguPersetujuan: 1,
    })
  })
})
