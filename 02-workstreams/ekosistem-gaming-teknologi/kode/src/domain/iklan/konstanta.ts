/** Konstanta modul iklan (TDD §4.1, §6.2). Modul murni. */

export const STATUS_KAMPANYE = [
  'draft',
  'submitted',
  'under_review',
  'awaiting_payment',
  'scheduled',
  'active',
  'paused',
  'completed',
  'rejected',
  'cancelled',
] as const
export type StatusKampanye = (typeof STATUS_KAMPANYE)[number]

export const LABEL_STATUS_KAMPANYE: Record<StatusKampanye, string> = {
  draft: 'Draf',
  submitted: 'Diajukan',
  under_review: 'Sedang ditinjau',
  awaiting_payment: 'Menunggu pembayaran',
  scheduled: 'Terjadwal',
  active: 'Tayang',
  paused: 'Dijeda',
  completed: 'Selesai',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan',
}

export const FORMAT_IKLAN = ['banner', 'sidebar', 'in-article', 'featured'] as const
export type FormatIklan = (typeof FORMAT_IKLAN)[number]

export const LABEL_FORMAT: Record<FormatIklan, string> = {
  banner: 'Banner',
  sidebar: 'Sidebar',
  'in-article': 'Di dalam artikel',
  featured: 'Unggulan',
}

/**
 * Slot tetap yang dipasang di kode halaman. Slot dibuat oleh migrasi, bukan dari admin, karena slot
 * dengan kunci lain tidak punya tempat tayang.
 */
export const SLOT_IKLAN = [
  {
    key: 'beranda-atas',
    placement: 'Beranda, di bawah hero',
    format: 'banner',
    width: 970,
    height: 250,
  },
  {
    key: 'artikel-tengah',
    placement: 'Artikel, setelah isi',
    format: 'in-article',
    width: 728,
    height: 90,
  },
  {
    key: 'artikel-sidebar',
    placement: 'Artikel, samping isi (desktop)',
    format: 'sidebar',
    width: 300,
    height: 250,
  },
] as const satisfies readonly {
  key: string
  placement: string
  format: FormatIklan
  width: number
  height: number
}[]
export type KunciSlot = (typeof SLOT_IKLAN)[number]['key']
export const KUNCI_SLOT = SLOT_IKLAN.map((s) => s.key) as KunciSlot[]

export const STATUS_PERSETUJUAN = ['menunggu', 'disetujui', 'ditolak'] as const
export const STATUS_PEMBAYARAN = ['menunggu', 'lunas', 'batal'] as const
export const METODE_PEMBAYARAN = ['transfer', 'tunai', 'lainnya'] as const

export interface Pembayaran {
  amount?: number | null
  status?: (typeof STATUS_PEMBAYARAN)[number] | null
}

/** Jumlah pembayaran berstatus `lunas` (IDR). */
export function totalLunas(payments: readonly Pembayaran[] | null | undefined): number {
  return (payments ?? []).reduce(
    (n, p) => (p.status === 'lunas' && Number.isFinite(p.amount) ? n + Number(p.amount) : n),
    0,
  )
}

/** Periode kampanye sah bila kedua tanggal valid dan mulai < selesai. */
export function cekPeriode(
  startAt: string | Date | null | undefined,
  endAt: string | Date | null | undefined,
): true | string {
  const a = startAt ? new Date(startAt).getTime() : NaN
  const b = endAt ? new Date(endAt).getTime() : NaN
  if (Number.isNaN(a) || Number.isNaN(b)) return 'Isi tanggal mulai dan selesai yang valid.'
  if (a >= b) return 'Tanggal selesai harus setelah tanggal mulai.'
  return true
}
