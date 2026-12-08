import { APIError, type CollectionBeforeChangeHook } from 'payload'
import { isAdmin } from '@/access'
import { KONTEKS_PERCAYA } from '@/collections/Users/hooks'
import type { User } from '@/payload-types'

const BATAS_HARIAN = 5
const MASA_AKUN_BARU_MS = 30 * 24 * 60 * 60 * 1000
const WIB_MS = 7 * 60 * 60 * 1000
const HARI_MS = 24 * 60 * 60 * 1000

// Awal hari kalender Asia/Jakarta (UTC+7, tanpa DST) sebagai instan UTC.
export function awalHariWIB(now: Date): Date {
  const geser = now.getTime() + WIB_MS
  return new Date(Math.floor(geser / HARI_MS) * HARI_MS - WIB_MS)
}

const tolak = (pesan: string, status = 403) => new APIError(pesan, status, undefined, true)

const idPenulis = (nilai: unknown): number | string | undefined =>
  typeof nilai === 'object' && nilai !== null ? (nilai as { id: number | string }).id : (nilai as number | string | undefined)

export const aturStatusTerbit: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  if (req.context[KONTEKS_PERCAYA]) return data
  const user = req.user as User | null
  // Tanpa user = kode server dengan overrideAccess (seeding); akses REST anonim sudah ditolak access.create/update.
  const admin = !user || isAdmin(user)

  const sebelum = operation === 'update' ? originalDoc?.status : undefined
  // Label sponsor terkunci bagi non-admin: tidak bisa dilepas untuk menghindari persetujuan ulang.
  if (!admin && operation === 'update' && originalDoc?.jenis === 'bersponsor') data.jenis = 'bersponsor'
  const jenis = data.jenis ?? originalDoc?.jenis ?? 'biasa'
  let status = data.status ?? sebelum ?? 'draf'

  if (!admin) {
    // Penulis tidak bisa memilih penulis lain atau mengisi tanggal terbit sendiri.
    data.penulis = operation === 'create' ? user!.id : idPenulis(originalDoc?.penulis)
    data.tanggalTerbit = originalDoc?.tanggalTerbit ?? undefined

    if (jenis === 'promo-jasa-web' || jenis === 'kurasi') throw tolak('Jenis ini hanya untuk admin')
    if (status === 'diturunkan' && sebelum !== 'diturunkan') throw tolak('Hanya admin yang dapat menurunkan artikel.')
    if (sebelum === 'diturunkan' && status !== 'diturunkan') {
      throw tolak('Artikel yang diturunkan hanya dapat dipulihkan oleh admin.')
    }
    if (status === 'terbit') {
      if (jenis === 'bersponsor') status = 'menunggu-persetujuan'
      else if (sebelum === 'menunggu-persetujuan') throw tolak('Hanya admin yang dapat menyetujui artikel ini.')
    }
  } else if (operation === 'create' && !data.penulis && user) {
    data.penulis = user.id
  }

  const masukTerbit = status === 'terbit' && sebelum !== 'terbit'
  const tanggalAda = data.tanggalTerbit ?? originalDoc?.tanggalTerbit

  if (masukTerbit && !admin && user?.disetujuiPada) {
    const sejakDisetujui = Date.now() - new Date(user.disetujuiPada).getTime()
    if (sejakDisetujui < MASA_AKUN_BARU_MS) {
      const { totalDocs } = await req.payload.count({
        collection: 'artikel',
        where: {
          and: [
            { penulis: { equals: user.id } },
            { tanggalTerbit: { greater_than_equal: awalHariWIB(new Date()).toISOString() } },
            ...(originalDoc?.id ? [{ id: { not_equals: originalDoc.id } }] : []),
          ],
        },
        overrideAccess: true,
        req,
      })
      if (totalDocs >= BATAS_HARIAN) throw tolak('Batas 5 terbitan per hari untuk akun baru', 400)
    }
  }

  data.status = status
  if (masukTerbit && !tanggalAda) data.tanggalTerbit = new Date().toISOString()
  return data
}
