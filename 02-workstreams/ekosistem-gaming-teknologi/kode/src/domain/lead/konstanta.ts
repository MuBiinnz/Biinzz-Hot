/**
 * Konstanta lead tanpa dependensi zod, aman diimpor komponen klien.
 * Jangan impor zod di sini: zod 4 menjalankan uji `Function("")` saat dimuat di
 * browser dan itu tercatat sebagai pelanggaran CSP `script-src` (eval).
 */
export const SUMBER_LEAD = ['kontak', 'advertise'] as const
export type SumberLead = (typeof SUMBER_LEAD)[number]

export const STATUS_LEAD = ['baru', 'dihubungi', 'proposal', 'menang', 'kalah', 'spam'] as const

export const ANGGARAN = {
  'di-bawah-5jt': 'Di bawah Rp5 juta',
  '5-15jt': 'Rp5–15 juta',
  '15-50jt': 'Rp15–50 juta',
  'di-atas-50jt': 'Di atas Rp50 juta',
  'belum-tahu': 'Belum tahu',
} as const
export type Anggaran = keyof typeof ANGGARAN

/** Nama field honeypot: disembunyikan dari manusia, biasanya diisi bot. */
export const FIELD_HONEYPOT = 'situs_web'
