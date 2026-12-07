import type { CollectionBeforeChangeHook, FieldHook } from 'payload'
import { isAdmin } from '@/access'
import { dekripsi, enkripsi } from '@/lib/enkripsi'
import type { User } from '@/payload-types'

// Hanya kode server yang bisa mengisi `context`; REST/GraphQL tidak bisa.
export const KONTEKS_PERCAYA = 'percayaiPengisianUser'

export const paksaPendaftaranAman: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  if (isAdmin(req.user as User | null)) return data
  if (req.context[KONTEKS_PERCAYA]) return data

  if (data.role === 'admin') {
    const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req })
    if (totalDocs === 0 && !req.user) {
      // Alur "buat pengguna pertama" Payload: pengguna pertama menjadi admin.
      return { ...data, status: 'disetujui' }
    }
    throw new Error('Pendaftaran sebagai admin tidak diizinkan.')
  }
  return { ...data, status: 'menunggu' }
}

export const catatPersetujuan: CollectionBeforeChangeHook = ({ data, originalDoc, operation }) => {
  const disetujuiKini = data.status === 'disetujui'
  const sebelumnya = operation === 'update' && originalDoc?.status === 'disetujui'
  if (disetujuiKini && !sebelumnya && !data.disetujuiPada) {
    return { ...data, disetujuiPada: new Date().toISOString() }
  }
  return data
}

export const enkripsiNomor: FieldHook = ({ value }) =>
  typeof value === 'string' && value ? enkripsi(value) : value

export const dekripsiNomor: FieldHook = ({ value }) =>
  typeof value === 'string' && value ? dekripsi(value) : value
