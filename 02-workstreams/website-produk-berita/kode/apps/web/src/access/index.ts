import type { Access, ClientUser, FieldAccess, Where } from 'payload'
import type { User } from '@/payload-types'

export const isAdmin = (user: User | null | undefined): boolean => user?.role === 'admin'

export const isKontributorAktif = (user: User | null | undefined): boolean =>
  (user?.role === 'penulis' || user?.role === 'developer') && user.status === 'disetujui'

export const adminAtauPemilik =
  (field: string): Access =>
  ({ req: { user } }) => {
    if (!user) return false
    if (isAdmin(user as User)) return true
    return { [field]: { equals: user.id } }
  }

export const hanyaAdmin: Access = ({ req: { user } }) => isAdmin(user as User | null)

export const hanyaAdminField: FieldAccess = ({ req: { user } }) => isAdmin(user as User | null)

type PenggunaPanel = ClientUser | null | undefined
const peranDari = (u: PenggunaPanel): string | undefined => (u as { role?: string } | null | undefined)?.role

// Menu panel ringkas: koleksi disembunyikan dari peran yang tidak membutuhkannya. Bukan kontrol akses; akses tetap diatur `access`.
export const tampilkanUntukPeran =
  (...peran: string[]) =>
  ({ user }: { user: PenggunaPanel }): boolean =>
    !(peranDari(user) === 'admin' || peran.includes(peranDari(user) ?? ''))

export const sembunyikanDariKontributor = ({ user }: { user: PenggunaPanel }): boolean => peranDari(user) !== 'admin'

// Kontributor hanya melihat dokumennya sendiri di daftar panel; admin melihat semua. Tidak mengubah `read`.
export const filterDaftarMilik =
  (field: 'penulis' | 'pemilik') =>
  ({ req: { user } }: { req: { user?: { id: number | string; role?: string } | null } }): Where | null =>
    !user || user.role === 'admin' ? null : { [field]: { equals: user.id } }
