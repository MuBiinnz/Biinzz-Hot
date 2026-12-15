import type { Access } from 'payload'

import { isAdminPlus, type PenggunaAkses } from './peran'

const pengguna = (u: unknown) => u as PenggunaAkses | null

/** Layanan, portofolio, halaman: visitor (dan editor/contributor) hanya melihat yang published. */
export const bacaPublished: Access = ({ req: { user } }) =>
  isAdminPlus(pengguna(user)) ? true : { published: { equals: true } }

/** Kelola konten perusahaan: admin ke atas (TDD §5.2; editor tidak). */
export const kelolaAdminPlus: Access = ({ req: { user } }) => isAdminPlus(pengguna(user))
