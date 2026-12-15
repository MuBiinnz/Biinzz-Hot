import { createLocalReq, type Payload } from 'payload'

import { logger } from '@/lib/logger'

import { jalankanTransisi } from './transisi-server'

const BATAS_PER_PUTARAN = 100

export interface HasilRapikanJadwal {
  diterbitkan: number
  gagal: number
}

/**
 * Merapikan status `scheduled → published` untuk artikel yang jadwalnya sudah tiba (TDD §6.1).
 * Pengunjung sudah melihat artikel itu sejak jadwal tiba (aturan visibilitas), jadi job ini hanya
 * menyamakan status, riwayat, dan audit. Setiap artikel diproses lewat transisi sistem sendiri-sendiri:
 * satu artikel gagal tidak menghentikan yang lain.
 */
export async function terbitkanJadwalJatuhTempo(
  payload: Payload,
  now: Date = new Date(),
): Promise<HasilRapikanJadwal> {
  const { docs } = await payload.find({
    collection: 'articles',
    overrideAccess: true,
    depth: 0,
    limit: BATAS_PER_PUTARAN,
    sort: 'publishAt',
    select: { status: true },
    where: {
      and: [
        { status: { equals: 'scheduled' } },
        { publishAt: { less_than_equal: now.toISOString() } },
      ],
    },
  })

  const hasil: HasilRapikanJadwal = { diterbitkan: 0, gagal: 0 }
  for (const { id } of docs) {
    try {
      const req = await createLocalReq({}, payload)
      const r = await jalankanTransisi({ req, idArtikel: id, ke: 'published', sistem: true, now })
      if (r.ok) hasil.diterbitkan += 1
      else {
        hasil.gagal += 1
        logger.warn('jadwal artikel tidak diterbitkan', { artikel: id, alasan: r.reason })
      }
    } catch (err) {
      hasil.gagal += 1
      logger.error('jadwal artikel gagal diproses', { artikel: id, err })
    }
  }
  if (docs.length) logger.info('jadwal artikel dirapikan', { ...hasil })
  return hasil
}
