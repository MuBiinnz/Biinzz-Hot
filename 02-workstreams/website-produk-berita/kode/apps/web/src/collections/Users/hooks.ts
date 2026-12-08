import { sql } from '@payloadcms/db-postgres'
import { APIError } from 'payload'
import type { CollectionAfterChangeHook, CollectionBeforeLoginHook, CollectionBeforeChangeHook, FieldHook, PayloadRequest } from 'payload'
import { isAdmin } from '@/access'
import { dekripsi, enkripsi } from '@/lib/enkripsi'
import type { User } from '@/payload-types'

// Hanya kode server yang bisa mengisi `context`; REST/GraphQL tidak bisa.
export const KONTEKS_PERCAYA = 'percayaiPengisianUser'

const KUNCI_ADMIN_PERTAMA = 7_301_001

// Kunci advisory tingkat transaksi: dua pendaftaran anonim serentak diserialkan,
// sehingga hanya satu yang melihat DB kosong. Gagal tertutup bila tanpa transaksi.
async function kunciAdminPertama(req: PayloadRequest): Promise<void> {
  const db = req.transactionID
    ? (req.payload.db as unknown as { sessions: Record<string, { db: { execute: (q: unknown) => Promise<unknown> } }> })
        .sessions[String(req.transactionID)]?.db
    : undefined
  if (!db) throw new Error('Pendaftaran admin pertama membutuhkan transaksi database.')
  await db.execute(sql`select pg_advisory_xact_lock(${KUNCI_ADMIN_PERTAMA})`)
}

export const paksaPendaftaranAman: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  if (isAdmin(req.user as User | null)) return data
  if (req.context[KONTEKS_PERCAYA]) return data

  // Tanggal persetujuan hanya dicatat sistem; nilai kiriman pendaftar dibuang.
  delete data.disetujuiPada

  if (!req.user) {
    await kunciAdminPertama(req)
    const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req })
    if (totalDocs === 0) {
      // Alur "buat pengguna pertama" Payload: pengguna pertama selalu admin.
      return { ...data, role: 'admin', status: 'disetujui' }
    }
  }
  if (data.role === 'admin') throw new Error('Pendaftaran sebagai admin tidak diizinkan.')
  return { ...data, status: 'menunggu' }
}

// Selalu cap waktu server saat masuk 'disetujui'; nilai kiriman klien diabaikan.
// Hanya kode server tepercaya (seed/tes) yang boleh menentukan tanggal sendiri.
export const catatPersetujuan: CollectionBeforeChangeHook = ({ data, originalDoc, operation, req }) => {
  if (req.context[KONTEKS_PERCAYA] && data.disetujuiPada) return data
  const disetujuiKini = data.status === 'disetujui'
  const sebelumnya = operation === 'update' && originalDoc?.status === 'disetujui'
  if (disetujuiKini && !sebelumnya) {
    return { ...data, disetujuiPada: new Date().toISOString() }
  }
  return data
}

export const enkripsiNomor: FieldHook = ({ value }) =>
  typeof value === 'string' && value ? enkripsi(value) : value

export const dekripsiNomor: FieldHook = ({ value }) =>
  typeof value === 'string' && value ? dekripsi(value) : value

// Akun dibekukan: artikel dan produk terbit/antreannya diturunkan. Berjalan dengan req pemanggil (admin/server), jadi hook Artikel tidak memblokir; tanpa flag konteks agar tidak bocor ke hook lain.
export const turunkanKontenAkunBeku: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if (doc.status !== 'dibekukan' || previousDoc?.status === 'dibekukan') return doc
  await req.payload.update({
    collection: 'artikel',
    where: {
      and: [
        { penulis: { equals: doc.id } },
        { status: { in: ['terbit', 'menunggu-persetujuan'] } },
      ],
    },
    data: { status: 'diturunkan' },
    overrideAccess: true,
    req,
  })
  await req.payload.update({
    collection: 'produk',
    where: { and: [{ pemilik: { equals: doc.id } }, { status: { equals: 'terbit' } }] },
    data: { status: 'diturunkan' },
    overrideAccess: true,
    req,
  })
  return doc
}

export const beritahuAdminPendaftar: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation !== 'create' || doc.status !== 'menunggu') return doc
  const tujuan = process.env.ADMIN_EMAIL
  if (!tujuan) {
    req.payload.logger.warn('ADMIN_EMAIL belum diatur; notifikasi pendaftar baru dilewati.')
    return doc
  }
  // Tidak di-await: pengiriman email tidak boleh menahan request pendaftaran maupun transaksinya.
  const { payload } = req
  void Promise.resolve()
    .then(() =>
      payload.sendEmail({
        to: tujuan,
        subject: `Pendaftar baru: ${doc.nama} (${doc.role})`,
        text: `${doc.nama} (${doc.email}) mendaftar sebagai ${doc.role} dan menunggu persetujuan di dashboard admin.`,
      }),
    )
    .catch((err) => payload.logger.error({ err }, 'Gagal mengirim email notifikasi pendaftar baru.'))
  return doc
}

// Akun non-admin yang belum/tidak lagi disetujui tidak boleh mendapat sesi (JWT), termasuk lewat REST.
export const tolakLoginBelumDisetujui: CollectionBeforeLoginHook = ({ user }) => {
  if (user.role !== 'admin' && user.status !== 'disetujui') {
    throw new APIError('Akun Anda belum disetujui admin.', 403, undefined, true)
  }
  return user
}
