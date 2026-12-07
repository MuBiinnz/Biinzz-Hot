export const LABEL_JENIS_WEBSITE = {
  'company-profile': 'Company profile',
  'toko-online': 'Toko online',
  'landing-page': 'Landing page',
  'aplikasi-web': 'Aplikasi web',
  lainnya: 'Lainnya',
} as const

export const LABEL_ANGGARAN = {
  '<2jt': 'Di bawah Rp2 juta',
  '2-5jt': 'Rp2–5 juta',
  '5-10jt': 'Rp5–10 juta',
  '>10jt': 'Di atas Rp10 juta',
  'belum-tahu': 'Belum tahu',
} as const

export type JenisWebsite = keyof typeof LABEL_JENIS_WEBSITE
export type AnggaranKisaran = keyof typeof LABEL_ANGGARAN
