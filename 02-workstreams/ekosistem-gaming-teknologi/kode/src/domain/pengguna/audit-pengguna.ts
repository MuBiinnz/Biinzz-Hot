import type { Peran, StatusPengguna } from '@/access/peran'

interface DataPengguna {
  role?: Peran | null
  status?: StatusPengguna | null
  canManageAds?: boolean | null
}

export type AksiAuditPengguna = 'pengguna.peran' | 'pengguna.status' | 'pengguna.izin-iklan'

export interface PerubahanSensitif {
  action: AksiAuditPengguna
  meta: { dari: unknown; ke: unknown }
}

/**
 * Perubahan akun yang wajib diaudit (TDD §8): peran, status, dan izin iklan.
 * Field lain (nama, bio, sesi login) tidak dicatat.
 */
export function perubahanSensitif(
  sebelum: DataPengguna,
  sesudah: DataPengguna,
): PerubahanSensitif[] {
  const hasil: PerubahanSensitif[] = []
  const cek = (field: keyof DataPengguna, action: AksiAuditPengguna) => {
    const dari = sebelum[field] ?? null
    const ke = sesudah[field] ?? null
    if (dari !== ke) hasil.push({ action, meta: { dari, ke } })
  }
  cek('role', 'pengguna.peran')
  cek('status', 'pengguna.status')
  cek('canManageAds', 'pengguna.izin-iklan')
  return hasil
}

interface Aktor {
  id: number | string
  role?: Peran | null
  status?: StatusPengguna | null
}

/** Siapa boleh membuat tautan undangan untuk akun `target` (TDD §5.2 kelola users). */
export function bolehMengundang(
  aktor: Aktor | null | undefined,
  target: { id: number | string; role?: Peran | null },
): boolean {
  if (!aktor || aktor.status === 'nonaktif') return false
  if (String(aktor.id) === String(target.id)) return false
  if (aktor.role === 'super-admin') return true
  if (aktor.role === 'admin') return target.role !== 'super-admin'
  return false
}
