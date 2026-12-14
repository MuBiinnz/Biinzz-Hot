import type { Peran, StatusPengguna } from '@/access/peran'

export interface Aktor {
  id: number | string
  role?: Peran | null
  status?: StatusPengguna | null
}

interface Masukan {
  actor: Aktor | null | undefined
  operation: 'create' | 'update'
  original?: Aktor
  data: { role?: Peran | null; status?: StatusPengguna | null; [key: string]: unknown }
}

/**
 * Aturan perubahan akun yang tidak bisa diungkapkan lewat access control per field (TDD §5.3).
 * Mengembalikan pesan error, atau null bila perubahan diizinkan.
 */
export function periksaPerubahanPengguna({
  actor,
  operation,
  original,
  data,
}: Masukan): string | null {
  // Operasi sistem (seed, pendaftaran user pertama) berjalan tanpa aktor.
  if (!actor) return null

  const aktorSuperAdmin = actor.role === 'super-admin'
  const menyentuhSuperAdmin = data.role === 'super-admin' || original?.role === 'super-admin'

  if (menyentuhSuperAdmin && !aktorSuperAdmin) {
    return 'Hanya super-admin yang dapat membuat atau mengubah akun super-admin.'
  }

  const ubahDiriSendiri =
    operation === 'update' && original && String(original.id) === String(actor.id)
  if (ubahDiriSendiri && aktorSuperAdmin) {
    const turunPeran = data.role != null && data.role !== 'super-admin'
    if (turunPeran || data.status === 'nonaktif') {
      return 'Super-admin tidak dapat menurunkan peran atau menonaktifkan akunnya sendiri.'
    }
  }

  return null
}
