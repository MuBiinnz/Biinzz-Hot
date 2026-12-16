import type { Access, FieldAccess } from 'payload'

import { hasRole, isAdminPlus, type PenggunaAkses } from './peran'

type PenggunaIklan = PenggunaAkses & { canManageAds?: boolean | null }

/**
 * Kelola iklan (TDD §5.2): admin+, atau editor yang diberi flag `canManageAds`.
 * Contributor tidak pernah, walau flag-nya tercentang.
 */
export const bolehKelolaIklan = (user: unknown): boolean => {
  const u = user as PenggunaIklan | null | undefined
  return isAdminPlus(u) || (hasRole(u, 'editor') && u?.canManageAds === true)
}

export const kelolaIklan: Access = ({ req: { user } }) => bolehKelolaIklan(user)
export const fieldKelolaIklan: FieldAccess = ({ req: { user } }) => bolehKelolaIklan(user)
