import type { Access, FieldAccess, Where } from 'payload'

import { STATUS_BOLEH_DIUBAH_PENULIS, wherePublik } from '@/domain/editorial/artikel'

import { isAdminPlus, isAktif, isEditorPlus, type PenggunaAkses } from './peran'

const pengguna = (u: unknown) => u as PenggunaAkses | null

const milikSendiri = (u: PenggunaAkses): Where => ({ author: { equals: u.id } })

/** Baca publik untuk koleksi referensi (kategori, tag). */
export const bacaPublik: Access = () => true

/** Kelola kategori/tag: editor ke atas (TDD §5.2). */
export const kelolaEditorPlus: Access = ({ req: { user } }) => isEditorPlus(pengguna(user))

export const fieldEditorPlus: FieldAccess = ({ req: { user } }) => isEditorPlus(pengguna(user))

/**
 * Baca artikel: editor+ semua; contributor artikel publik + milik sendiri; visitor hanya publik.
 * Artikel privat orang lain tersaring dari query, jadi akses lewat ID menghasilkan 404.
 */
export const bacaArtikel: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  if (isEditorPlus(u)) return true
  const publik = wherePublik(new Date())
  if (isAktif(u)) return { or: [publik, milikSendiri(u)] }
  return publik
}

/**
 * Baca riwayat revisi (versions, EDT-08): editor+ semua; contributor hanya versi artikel miliknya.
 * Tanpa aturan ini Payload mengizinkan semua pengguna login membaca semua versi, termasuk draf orang lain.
 */
export const bacaVersiArtikel: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  if (isEditorPlus(u)) return true
  if (!isAktif(u)) return false
  return { 'version.author': { equals: u.id } }
}

/** Buat artikel: semua akun aktif. Penulis contributor dipaksa ke dirinya lewat hook. */
export const buatArtikel: Access = ({ req: { user } }) => isAktif(pengguna(user))

/** Ubah isi: editor+ semua; contributor hanya milik sendiri yang masih draft/revisi. */
export const ubahArtikel: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  if (isEditorPlus(u)) return true
  if (!isAktif(u)) return false
  return { and: [milikSendiri(u), { status: { in: STATUS_BOLEH_DIUBAH_PENULIS } }] }
}

/** Hapus: hanya draft. Admin+ semua draft, contributor draft miliknya, editor tidak (TDD §5.2). */
export const hapusArtikel: Access = ({ req: { user } }) => {
  const u = pengguna(user)
  const draft: Where = { status: { equals: 'draft' } }
  if (isAdminPlus(u)) return draft
  if (isEditorPlus(u) || !isAktif(u)) return false
  return { and: [milikSendiri(u), draft] }
}
