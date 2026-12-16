import type { StatusKampanye } from '@/domain/iklan/konstanta'

/** Label tombol transisi kampanye (kata kerja). */
export function labelAksiKampanye(dari: StatusKampanye, ke: StatusKampanye): string {
  switch (ke) {
    case 'submitted':
      return 'Ajukan'
    case 'under_review':
      return 'Mulai tinjau'
    case 'awaiting_payment':
      return 'Setujui, tunggu pembayaran'
    case 'scheduled':
      return 'Jadwalkan'
    case 'active':
      return dari === 'paused' ? 'Lanjutkan tayang' : 'Tayangkan sekarang'
    case 'paused':
      return 'Jeda'
    case 'completed':
      return 'Selesaikan'
    case 'rejected':
      return 'Tolak'
    case 'cancelled':
      return 'Batalkan kampanye'
    default:
      return ke
  }
}

/** Transisi yang butuh alasan tertulis sebelum dijalankan. */
export const perluAlasan = (ke: StatusKampanye) =>
  ke === 'paused' || ke === 'rejected' || ke === 'cancelled'
