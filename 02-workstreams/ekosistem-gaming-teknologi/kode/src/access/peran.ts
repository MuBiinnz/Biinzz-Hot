export const PERAN = ['super-admin', 'admin', 'editor', 'contributor'] as const
export type Peran = (typeof PERAN)[number]

export const STATUS_PENGGUNA = ['aktif', 'nonaktif'] as const
export type StatusPengguna = (typeof STATUS_PENGGUNA)[number]

/** Bentuk minimum pengguna yang dibutuhkan pemeriksaan akses. */
export interface PenggunaAkses {
  id: number | string
  role?: Peran | null
  status?: StatusPengguna | null
}

type MungkinPengguna = PenggunaAkses | null | undefined

export const isAktif = (u: MungkinPengguna): u is PenggunaAkses => !!u && u.status !== 'nonaktif'

// Sengaja bukan type guard: hasil `false` tidak boleh menyempitkan tipe menjadi `never`.
export const hasRole = (u: MungkinPengguna, ...peran: Peran[]): boolean =>
  isAktif(u) && !!u.role && peran.includes(u.role)

export const isSuperAdmin = (u: MungkinPengguna) => hasRole(u, 'super-admin')
export const isAdminPlus = (u: MungkinPengguna) => hasRole(u, 'super-admin', 'admin')
export const isEditorPlus = (u: MungkinPengguna) => hasRole(u, 'super-admin', 'admin', 'editor')
