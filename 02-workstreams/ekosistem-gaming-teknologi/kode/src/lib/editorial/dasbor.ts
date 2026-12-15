import type { Payload, Where } from 'payload'

import { isEditorPlus, type PenggunaAkses } from '@/access/peran'
import { STATUS_ARTIKEL, type StatusArtikel } from '@/domain/editorial/artikel'

export interface ArtikelRingkas {
  id: number
  title: string
  status: StatusArtikel
  updatedAt: string
}

export interface NotifikasiRingkas {
  id: number
  message: string
  link?: string | null
  readAt?: string | null
  createdAt: string
}

export interface CatatanEditor {
  idArtikel: number
  judulArtikel: string
  toStatus: StatusArtikel
  notes: string
  createdAt: string
}

export interface DataDasbor {
  /** Jumlah artikel milik pengguna per status (semua status ada, nilai 0 bila kosong). */
  jumlahSaya: Record<StatusArtikel, number>
  artikelSaya: ArtikelRingkas[]
  catatanTerakhir: CatatanEditor | null
  notifikasi: NotifikasiRingkas[]
  belumDibaca: number
  /** Hanya untuk editor+: artikel yang menunggu review. */
  antreanReview: { submitted: number; in_review: number } | null
}

const BATAS_ARTIKEL = 8
const BATAS_NOTIFIKASI = 10

/**
 * Data dashboard admin (EDT-07, TDD §7.2). Semua query berjalan dengan hak akses pengguna
 * (`overrideAccess: false`), jadi hanya data miliknya yang terbaca.
 */
export async function ambilDasbor(payload: Payload, user: PenggunaAkses): Promise<DataDasbor> {
  const sebagai = { overrideAccess: false, user, depth: 0 } as const
  const milikSaya: Where = { author: { equals: user.id } }

  const hitungStatus = (status: StatusArtikel, where: Where = milikSaya) =>
    payload
      .count({
        collection: 'articles',
        ...sebagai,
        where: { and: [where, { status: { equals: status } }] },
      })
      .then((r) => r.totalDocs)

  const [jumlah, artikel, catatan, notif, belumDibaca, antrean] = await Promise.all([
    Promise.all(STATUS_ARTIKEL.map((s) => hitungStatus(s))),
    payload.find({
      collection: 'articles',
      ...sebagai,
      where: milikSaya,
      sort: '-updatedAt',
      limit: BATAS_ARTIKEL,
      select: { title: true, status: true, updatedAt: true },
    }),
    payload.find({
      collection: 'editorial-reviews',
      ...sebagai,
      depth: 1,
      where: {
        and: [
          { 'article.author': { equals: user.id } },
          { toStatus: { in: ['revision_requested', 'rejected'] } },
          { notes: { exists: true } },
        ],
      },
      sort: '-createdAt',
      limit: 1,
    }),
    payload.find({
      collection: 'notifications',
      ...sebagai,
      sort: '-createdAt',
      limit: BATAS_NOTIFIKASI,
    }),
    payload.count({
      collection: 'notifications',
      ...sebagai,
      where: { readAt: { exists: false } },
    }),
    isEditorPlus(user)
      ? Promise.all([
          hitungStatus('submitted', { id: { exists: true } }),
          hitungStatus('in_review', { id: { exists: true } }),
        ])
      : Promise.resolve(null),
  ])

  const review = catatan.docs[0]
  const artikelReview = review && typeof review.article === 'object' ? review.article : null

  return {
    jumlahSaya: Object.fromEntries(STATUS_ARTIKEL.map((s, i) => [s, jumlah[i]])) as Record<
      StatusArtikel,
      number
    >,
    artikelSaya: artikel.docs.map((a) => ({
      id: a.id,
      title: a.title,
      status: a.status,
      updatedAt: a.updatedAt,
    })),
    catatanTerakhir:
      review && artikelReview && review.notes
        ? {
            idArtikel: artikelReview.id,
            judulArtikel: artikelReview.title,
            toStatus: review.toStatus,
            notes: review.notes,
            createdAt: review.createdAt,
          }
        : null,
    notifikasi: notif.docs.map((n) => ({
      id: n.id,
      message: n.message,
      link: n.link,
      readAt: n.readAt,
      createdAt: n.createdAt,
    })),
    belumDibaca: belumDibaca.totalDocs,
    antreanReview: antrean ? { submitted: antrean[0], in_review: antrean[1] } : null,
  }
}
