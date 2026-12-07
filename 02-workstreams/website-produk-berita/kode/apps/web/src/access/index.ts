import type { Access } from 'payload'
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
