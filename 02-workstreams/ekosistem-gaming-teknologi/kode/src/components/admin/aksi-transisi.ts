import type { StatusArtikel } from '@/domain/editorial/artikel'

/** Isian tambahan sebelum transisi dijalankan; null = langsung jalan saat tombol ditekan. */
export type Isian = 'catatan' | 'jadwal' | 'konfirmasi' | null

/** Label tombol berupa kata kerja, sesuai status asal dan tujuan. */
export function labelAksi(dari: StatusArtikel, ke: StatusArtikel): string {
  switch (ke) {
    case 'submitted':
      return dari === 'revision_requested' ? 'Kirim ulang ke editor' : 'Kirim ke editor'
    case 'in_review':
      return 'Mulai review'
    case 'revision_requested':
      return 'Minta revisi'
    case 'rejected':
      return 'Tolak'
    case 'approved':
      return dari === 'scheduled' ? 'Batalkan jadwal' : 'Setujui'
    case 'scheduled':
      return 'Jadwalkan'
    case 'published':
      if (dari === 'archived') return 'Terbitkan ulang'
      if (dari === 'scheduled') return 'Terbitkan sesuai jadwal'
      return 'Terbitkan sekarang'
    case 'archived':
      return 'Arsipkan'
    default:
      return ke
  }
}

export function perluIsian(dari: StatusArtikel, ke: StatusArtikel): Isian {
  if (ke === 'revision_requested' || ke === 'rejected') return 'catatan'
  if (ke === 'scheduled') return 'jadwal'
  if (ke === 'archived') return 'konfirmasi'
  return null
}
