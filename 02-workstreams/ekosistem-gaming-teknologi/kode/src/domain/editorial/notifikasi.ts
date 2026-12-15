import type { StatusArtikel } from './artikel'

export const JENIS_NOTIFIKASI = [
  'artikel.dikirim',
  'artikel.direview',
  'artikel.revisi',
  'artikel.ditolak',
  'artikel.disetujui',
  'artikel.dijadwalkan',
  'artikel.terbit',
  'artikel.diarsipkan',
] as const
export type JenisNotifikasi = (typeof JENIS_NOTIFIKASI)[number]

export interface RencanaNotifikasi {
  /** `penulis` = pemilik artikel; `editor` = semua editor+ aktif. Aktor tidak pernah dikirimi. */
  penerima: 'penulis' | 'editor'
  type: JenisNotifikasi
  message: string
}

const PANJANG_CATATAN = 200

const ringkas = (teks: string) =>
  teks.length > PANJANG_CATATAN ? `${teks.slice(0, PANJANG_CATATAN - 1).trimEnd()}…` : teks

/**
 * Notifikasi in-app untuk satu transisi (TDD §6.1, §8): submit → editor; keputusan editor dan
 * penerbitan → penulis. Mengembalikan null bila transisi tidak perlu diberitahukan.
 */
export function rencanaNotifikasi(
  judul: string,
  ke: StatusArtikel,
  notes?: string | null,
): RencanaNotifikasi | null {
  const j = `"${judul}"`
  const catatan = notes?.trim() ? ` Catatan: ${ringkas(notes.trim())}` : ''
  switch (ke) {
    case 'submitted':
      return {
        penerima: 'editor',
        type: 'artikel.dikirim',
        message: `Artikel ${j} menunggu review.`,
      }
    case 'in_review':
      return {
        penerima: 'penulis',
        type: 'artikel.direview',
        message: `Artikel ${j} sedang direview editor.`,
      }
    case 'revision_requested':
      return {
        penerima: 'penulis',
        type: 'artikel.revisi',
        message: `Editor meminta revisi untuk ${j}.${catatan}`,
      }
    case 'rejected':
      return {
        penerima: 'penulis',
        type: 'artikel.ditolak',
        message: `Artikel ${j} ditolak.${catatan}`,
      }
    case 'approved':
      return { penerima: 'penulis', type: 'artikel.disetujui', message: `Artikel ${j} disetujui.` }
    case 'scheduled':
      return {
        penerima: 'penulis',
        type: 'artikel.dijadwalkan',
        message: `Artikel ${j} dijadwalkan terbit.`,
      }
    case 'published':
      return { penerima: 'penulis', type: 'artikel.terbit', message: `Artikel ${j} sudah terbit.` }
    case 'archived':
      return {
        penerima: 'penulis',
        type: 'artikel.diarsipkan',
        message: `Artikel ${j} diarsipkan dari situs.`,
      }
    default:
      return null
  }
}
