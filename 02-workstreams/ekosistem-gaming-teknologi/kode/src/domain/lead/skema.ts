import { z } from 'zod'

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

const teksOpsional = (maks: number, pesan: string) =>
  z
    .string()
    .trim()
    .max(maks, pesan)
    .optional()
    .transform((v) => (v ? v : undefined))

const skemaLead = z.object({
  nama: z
    .string({ error: 'Nama wajib diisi.' })
    .trim()
    .min(1, { error: 'Nama wajib diisi.', abort: true })
    .min(2, 'Nama minimal 2 karakter.')
    .max(100, 'Nama maksimal 100 karakter.'),
  email: z
    .string({ error: 'Email wajib diisi.' })
    .trim()
    .min(1, 'Email wajib diisi.')
    .max(254, 'Email terlalu panjang.')
    .pipe(z.email('Format email belum benar, contoh: nama@domain.com.')),
  telepon: teksOpsional(20, 'Nomor telepon maksimal 20 karakter.').refine(
    (v) => v === undefined || /^[0-9+()\-\s]{6,20}$/.test(v),
    'Nomor telepon hanya boleh angka, spasi, +, -, dan tanda kurung.',
  ),
  perusahaan: teksOpsional(120, 'Nama perusahaan maksimal 120 karakter.'),
  layanan: z
    .string()
    .optional()
    .transform((v) => (v && /^\d+$/.test(v) ? Number(v) : undefined)),
  anggaran: z
    .string()
    .optional()
    .transform((v) => (v && v in ANGGARAN ? (v as Anggaran) : undefined)),
  pesan: z
    .string({ error: 'Pesan wajib diisi.' })
    .trim()
    .min(1, { error: 'Pesan wajib diisi.', abort: true })
    .min(20, 'Ceritakan kebutuhanmu minimal 20 karakter.')
    .max(2000, 'Pesan maksimal 2.000 karakter.'),
  setuju: z.literal('on', { error: 'Centang persetujuan agar kami bisa menghubungimu.' }),
})

export type DataLead = z.output<typeof skemaLead>
export type GalatLead = Partial<Record<keyof z.input<typeof skemaLead>, string>>

/** Validasi isian form. Galat dikembalikan per field (pesan pertama tiap field). */
export function validasiLead(
  input: Record<string, string | undefined>,
): { ok: true; data: DataLead } | { ok: false; galat: GalatLead } {
  const hasil = skemaLead.safeParse(input)
  if (hasil.success) return { ok: true, data: hasil.data }
  const galat: GalatLead = {}
  for (const issue of hasil.error.issues) {
    const kunci = issue.path[0] as keyof GalatLead
    galat[kunci] ??= issue.message
  }
  return { ok: false, galat }
}
