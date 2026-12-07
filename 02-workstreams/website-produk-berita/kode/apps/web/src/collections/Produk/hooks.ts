import { APIError, type CollectionBeforeChangeHook } from 'payload'
import { isAdmin } from '@/access'
import type { User } from '@/payload-types'

const tolak = (pesan: string, status = 403) => new APIError(pesan, status, undefined, true)

const idDari = (nilai: unknown): number | string | undefined =>
  typeof nilai === 'object' && nilai !== null ? (nilai as { id: number | string }).id : (nilai as number | string | undefined)

export const aturProduk: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  const user = req.user as User | null
  // Tanpa user = kode server dengan overrideAccess; akses REST anonim sudah ditolak access.create/update.
  if (!user || isAdmin(user)) {
    if (operation === 'create' && !data.pemilik && user) data.pemilik = user.id
    return data
  }

  data.pemilik = operation === 'create' ? user.id : idDari(originalDoc?.pemilik)

  const jenisId = idDari(data.jenis ?? originalDoc?.jenis)
  const jenis = jenisId
    ? await req.payload.findByID({ collection: 'jenis-produk', id: jenisId, depth: 0, overrideAccess: true, req })
    : null
  if (jenis?.slug !== 'game') throw tolak('Developer hanya bisa menambahkan game')

  const sebelum = operation === 'update' ? originalDoc?.status : undefined
  const status = data.status ?? sebelum ?? 'draf'
  if (status === 'diturunkan' && sebelum !== 'diturunkan') throw tolak('Hanya admin yang dapat menurunkan produk.')
  if (sebelum === 'diturunkan' && status !== 'diturunkan') {
    throw tolak('Produk yang diturunkan hanya dapat dipulihkan oleh admin.')
  }
  data.status = status
  return data
}
